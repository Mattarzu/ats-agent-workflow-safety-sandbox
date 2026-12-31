import { spawnSync } from "node:child_process";
import {
  closeSync, mkdtempSync, mkdirSync, openSync, readdirSync, readFileSync,
  rmSync, symlinkSync, writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { createSession } from "../mcp/session.js";
import { buildMoveHighScoreCandidatesPlan } from "../workflow/planner.js";
import { getReviewId } from "../workflow/review.js";

const cli = fileURLToPath(new URL("../cli/mcp.ts", import.meta.url));
const reviewed = buildMoveHighScoreCandidatesPlan({
  job: jobs[0]!, candidates, applications, minimumScore: 80
});
const reviewId = getReviewId(reviewed);
const approval = ["--approve-review", reviewId];

function request(id: number | string, method: string, params: Record<string, unknown> = {}) {
  return { jsonrpc: "2.0", id, method, params };
}
const initialize = request(0, "initialize", {
  protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" }
});
const initialized = { jsonrpc: "2.0", method: "notifications/initialized" };
const handshake = [initialize, initialized];

function preview(id: number, args: Record<string, unknown> = {}) {
  return request(id, "tools/call", { name: "run_workflow_dry_run", arguments: args });
}
function execute(id: number, args: Record<string, unknown> = {}) {
  return request(id, "tools/call", {
    name: "execute_approved_workflow", arguments: { reviewId, ...args }
  });
}

let cwd: string;
beforeEach(() => { cwd = mkdtempSync(join(tmpdir(), "ats-mcp-")); });
afterEach(() => { rmSync(cwd, { recursive: true, force: true }); });

// Exercise the real stdio entry point, including framing, in sandboxes without IPC sockets.
function run(messages: unknown[], args: string[] = []) {
  const input = join(cwd, "in");
  const output = join(cwd, "out");
  const errors = join(cwd, "err");
  writeFileSync(input, messages.map((m) =>
    typeof m === "string" ? m : JSON.stringify(m)
  ).join("\n") + "\n");
  const stdio = [openSync(input, "r"), openSync(output, "w"), openSync(errors, "w")];
  try {
    const child = spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), cli, ...args], {
      cwd, stdio, timeout: 5000
    });
    if (child.error) throw child.error;
    const stderr = readFileSync(errors, "utf8");
    const stdout = readFileSync(output, "utf8");
    const replies = stdout ? stdout.trimEnd().split("\n").map((line) => JSON.parse(line)) : [];
    return { status: child.status, stderr, replies };
  } finally {
    stdio.forEach(closeSync);
  }
}

function session(messages: unknown[], args: string[] = []) {
  const { status, stderr, replies } = run([...handshake, ...messages], args);
  expect(status, stderr).toBe(0);
  expect(replies.shift()).toMatchObject({ id: 0, result: { capabilities: { tools: {} } } });
  return replies;
}

describe("MCP stdio", () => {
  it("negotiates a tools-only session and ignores notifications without running them", () => {
    const { status, stderr, replies } = run([
      preview(1), initialized, initialize, preview(2), initialized,
      request("list", "tools/list"), preview(3),
      { jsonrpc: "2.0", method: "tools/call", params: execute(4).params },
      request("ping", "ping"), initialize
    ], approval);
    expect(status, stderr).toBe(0);
    expect(replies.map((r) => r.id)).toEqual([1, 0, 2, "list", 3, "ping", 0]);
    expect(replies[0].error).toBeDefined();
    expect(replies[1]).toMatchObject({
      jsonrpc: "2.0", result: { protocolVersion: "2025-06-18", capabilities: { tools: {} } }
    });
    expect(replies[2].error).toBeDefined();
    expect(replies[3].result.tools).toMatchObject([
      { name: "run_workflow_dry_run", inputSchema: { additionalProperties: false } },
      { name: "execute_approved_workflow", inputSchema: { required: ["reviewId"] } }
    ]);
    expect(replies[5].result).toEqual({});
    expect(replies[6].error).toBeDefined();
    expect(readdirSync(cwd)).not.toContain("audit");
  });

  it("returns a CLI-compatible preview but never grants approval through tool arguments", () => {
    const [dryRun, forged, denied] = session([preview(1), execute(2, { approved: true }), execute(3)]);
    const data = dryRun.result.structuredContent;
    expect(JSON.parse(dryRun.result.content[0].text)).toEqual(data);
    expect(data).toMatchObject({
      reviewId, validation: { valid: true }, plan: { mode: "dry-run", actions: reviewed.actions }
    });
    expect(JSON.stringify(data)).not.toContain("@example.com");
    expect(forged.error.code).toBe(-32602);
    expect(denied.result.isError).toBe(true);
    expect(readdirSync(cwd)).not.toContain("audit");
  });

  it("requires the latest preview and consumes approval once, even across retries", () => {
    const replies = session([
      execute(1), preview(2), preview(3, { minimumScore: 90 }), execute(4),
      preview(5), execute(6, { reviewId: "0".repeat(64) }), execute(7),
      preview(8), execute(9)
    ], approval);
    const byId = new Map(replies.map((r) => [r.id, r.result]));
    for (const id of [1, 4, 6, 9]) expect(byId.get(id).isError).toBe(true);
    const success = byId.get(7).structuredContent;
    expect(success).toMatchObject({ reviewId, movedApplications: 3, emailDrafts: 3 });
    const audit = join(cwd, "audit");
    expect(readdirSync(audit)).toHaveLength(1);
    const record = JSON.parse(readFileSync(join(cwd, success.auditLog), "utf8"));
    expect(record).toMatchObject({
      mode: "execute", reviewId, minimumScore: 80, totalActions: 6, actions: reviewed.actions
    });
    expect(JSON.stringify(success)).not.toContain("Subject:");
  });

  it("binds a custom score to the approved preview across process restarts", () => {
    const [first] = session([preview(1, { minimumScore: 90 })]);
    const custom = first.result.structuredContent;
    expect(custom.plan.actions).toHaveLength(4);
    const [, denied, , approved] = session([
      preview(1), execute(2), preview(3, { minimumScore: 90 }),
      execute(4, { reviewId: custom.reviewId })
    ], ["--approve-review", custom.reviewId]);
    expect(denied.result.isError).toBe(true);
    const success = approved.result.structuredContent;
    expect(success).toMatchObject({ reviewId: custom.reviewId, movedApplications: 2, emailDrafts: 2 });
    const record = JSON.parse(readFileSync(join(cwd, success.auditLog), "utf8"));
    expect(record).toMatchObject({ minimumScore: 90, actions: custom.plan.actions });
    expect(readdirSync(join(cwd, "audit"))).toHaveLength(1);
  });

  it("rechecks the reviewed plan against changed data before auditing", () => {
    const handle = createSession(reviewId);
    handle(initialize);
    handle(initialized);
    expect(handle(preview(1))).toMatchObject({ result: { structuredContent: { reviewId } } });

    const job = jobs[0]!;
    const title = job.title;
    const directory = vi.spyOn(process, "cwd").mockReturnValue(cwd);
    try {
      job.title = "Different job title";
      expect(handle(execute(2))).toMatchObject({
        result: { isError: true, content: [{ text: expect.stringContaining("reviewed workflow") }] }
      });
    } finally {
      job.title = title;
      directory.mockRestore();
    }
    expect(readdirSync(cwd)).not.toContain("audit");
  });

  it("discards oversized requests through the newline and resumes after bad frames", () => {
    const oversized = JSON.stringify(execute(2)).padStart(65537);
    const [, large, malformed, batch, unknown, pong] = session([
      preview(1), oversized, "{", [], request(3, "not/a/method"), request(4, "ping")
    ], approval);
    expect(large.error.code).toBe(-32700);
    expect(malformed.error.code).toBe(-32700);
    expect(batch.error.code).toBe(-32600);
    expect(unknown.error.code).toBe(-32601);
    expect(pong).toEqual({ jsonrpc: "2.0", id: 4, result: {} });
    expect(readdirSync(cwd)).not.toContain("audit");
  });

  it("rejects unknown tools, invalid scores, injected plans and extra arguments", () => {
    const [valid, ...invalid] = session([
      preview(1), execute(2, { reviewId: null }), execute(3, { minimumScore: 0 }),
      request(4, "tools/call", { name: "move_application" }),
      preview(5, { minimumScore: "80" }), preview(6, { minimumScore: 101 }),
      preview(7, { minimumScore: -1 }), preview(8, { plan: reviewed })
    ], approval);
    expect(valid.result.structuredContent.reviewId).toBe(reviewId);
    expect(invalid).toHaveLength(7);
    for (const reply of invalid) expect(reply.error.code).toBe(-32602);
    expect(readdirSync(cwd)).not.toContain("audit");
  });

  it("never dispatches malformed requests against a matching approval", () => {
    const call = execute(2);
    const [, ...rejected] = session([
      preview(1), { ...call, id: null }, { ...call, jsonrpc: "1.0" }, { ...call, result: {} },
      { ...call, params: { ...call.params, _meta: [] } },
      { ...call, params: { ...call.params, approved: true } }
    ], approval);
    expect(rejected.map((r) => r.error.code)).toEqual([-32600, -32600, -32600, -32602, -32602]);
    expect(readdirSync(cwd)).not.toContain("audit");
  });

  it("does not report success or reuse approval if the audit directory is a symlink", () => {
    const target = join(cwd, "elsewhere");
    mkdirSync(target);
    symlinkSync(target, join(cwd, "audit"), "dir");
    const [, failed, retry] = session([preview(1), execute(2), execute(3)], approval);
    expect(failed.result.isError).toBe(true);
    expect(failed.result.content[0].text).toMatch(/audit/i);
    expect(retry.result.isError).toBe(true);
    expect(retry.result.content[0].text).toMatch(/approval/i);
    expect(readdirSync(target)).toEqual([]);
  });

  it("refuses malformed launch approval before reading any requests", () => {
    const result = run([...handshake, preview(1), execute(2)], ["--approve-review", "bad"]);
    expect(result.status).toBe(1);
    expect(result.replies).toEqual([]);
    expect(result.stderr).toContain("--approve-review");
  });
});
