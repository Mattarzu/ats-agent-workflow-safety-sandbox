import { spawn } from "node:child_process";
import { once } from "node:events";
import * as fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { writeAuditLog } from "../workflow/auditLogger.js";
import { executeWorkflow } from "../workflow/executor.js";
import { buildMoveHighScoreCandidatesPlan } from "../workflow/planner.js";
import { getReviewId } from "../workflow/review.js";

// Keep real filesystem operations, with a configurable export for fault injection.
vi.mock("node:fs", async (original) => ({ ...await original<typeof fs>() }));

const data = { job: jobs[0]!, candidates, applications };

function approvedPlan(minimumScore: number) {
  const plan = buildMoveHighScoreCandidatesPlan({ ...data, minimumScore });
  const reviewId = getReviewId(plan);
  plan.mode = "execute";
  const result = executeWorkflow({ ...data, plan, reviewId, approved: true });
  expect(result.executed).toBe(true);
  return { plan, reviewId };
}

describe("audit history", () => {
  let cwd: string;
  let audit: string;

  beforeEach(() => {
    cwd = fs.mkdtempSync(join(tmpdir(), "ats-audit-"));
    audit = join(cwd, "audit");
    vi.spyOn(process, "cwd").mockReturnValue(cwd);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(cwd, { recursive: true, force: true });
  });

  it("retains both approved runs in one millisecond without changing review identity", () => {
    vi.spyOn(Date, "now").mockReturnValue(1700000000000);
    const first = approvedPlan(80);
    const second = approvedPlan(90);
    const repeat = approvedPlan(80);
    const path = writeAuditLog(first.plan, first.reviewId);
    const other = writeAuditLog(second.plan, second.reviewId);

    expect(JSON.parse(fs.readFileSync(path, "utf8"))).toMatchObject({
      minimumScore: 80, totalActions: 6, reviewId: first.reviewId
    });
    expect(JSON.parse(fs.readFileSync(other, "utf8"))).toMatchObject({
      minimumScore: 90, totalActions: 4, reviewId: second.reviewId
    });
    expect(first.plan.workflowId).not.toBe(second.plan.workflowId);
    expect(first.plan.workflowId).not.toBe(repeat.plan.workflowId);
    expect(first.reviewId).toBe(repeat.reviewId);
  });

  it("preserves a legacy file byte for byte when the same plan is logged again", () => {
    const { plan, reviewId } = approvedPlan(80);
    plan.workflowId = "wf_1700000000000";
    const path = writeAuditLog(plan);
    expect(path).toBe(join(audit, plan.workflowId + ".json"));
    const original = fs.readFileSync(path, "utf8");
    const retry = writeAuditLog(plan, reviewId);

    expect(retry).not.toBe(path);
    expect(fs.readFileSync(path, "utf8")).toBe(original);
    expect(JSON.parse(fs.readFileSync(retry, "utf8"))).toMatchObject({ ...plan, reviewId });
    expect(fs.readdirSync(audit)).toHaveLength(2);
  });

  it("keeps a complete record per process sharing a workflow ID", async () => {
    const logger = new URL("../workflow/auditLogger.ts", import.meta.url);
    const runs = [80, 90, 81, 95].map(approvedPlan);
    const exits = await Promise.all(runs.map(async ({ plan, reviewId }) => {
      plan.workflowId = "wf_shared";
      const script = `
        import { writeAuditLog } from "${logger.href}";
        writeAuditLog(JSON.parse(process.argv[1]), process.argv[2]);
      `;
      const child = spawn(process.execPath, [
        "--import", import.meta.resolve("tsx"), "--input-type=module", "-e", script,
        JSON.stringify(plan), reviewId
      ], { cwd, stdio: "inherit" });
      const [status] = await once(child, "exit");
      return status;
    }));
    expect(exits).toEqual([0, 0, 0, 0]);
    const records = fs.readdirSync(audit).map((name) =>
      JSON.parse(fs.readFileSync(join(audit, name), "utf8"))
    );
    expect(records).toHaveLength(runs.length);
    for (const { plan, reviewId } of runs) {
      expect(records).toContainEqual(expect.objectContaining({ ...plan, reviewId }));
    }
  });

  it("preserves a long custom ID in the record while allowing repeat writes", () => {
    const { plan } = approvedPlan(80);
    plan.workflowId = "w".repeat(240);
    const first = writeAuditLog(plan);
    const second = writeAuditLog(plan);
    expect(first).not.toBe(second);
    expect(JSON.parse(fs.readFileSync(second, "utf8")).workflowId).toBe(plan.workflowId);
  });

  it("propagates publication failures and cleans up without touching earlier records", () => {
    const { plan } = approvedPlan(80);
    const first = writeAuditLog(plan);
    const before = fs.readFileSync(first, "utf8");
    vi.spyOn(fs, "linkSync").mockImplementationOnce(() => {
      throw Object.assign(new Error("link failed"), { code: "EPERM" });
    });

    expect(() => writeAuditLog(plan)).toThrow("link failed");
    expect(fs.readdirSync(audit)).toHaveLength(1);
    expect(fs.readFileSync(first, "utf8")).toBe(before);
  });

  it("never publishes a partial JSON file if a write fails midway", () => {
    const { plan } = approvedPlan(80);
    const write = fs.writeFileSync;
    vi.spyOn(fs, "writeFileSync").mockImplementationOnce((file) => {
      write(file, '{"timestamp":');
      expect(fs.readdirSync(audit).filter((name) => name.endsWith(".json"))).toEqual([]);
      throw new Error("disk full");
    });

    expect(() => writeAuditLog(plan)).toThrow("disk full");
    expect(fs.readdirSync(audit)).toEqual([]);
  });
});
