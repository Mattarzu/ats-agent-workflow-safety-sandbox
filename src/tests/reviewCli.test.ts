import { spawnSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

function run(cwd: string, script: string, ...args: string[]) {
  const cli = fileURLToPath(new URL(`../cli/${script}.ts`, import.meta.url));
  // File-backed output also works in sandboxes without IPC sockets.
  const output = join(cwd, "console.txt");
  const fd = openSync(output, "w");
  try {
    const result = spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), cli, ...args], {
      cwd, stdio: ["ignore", fd, fd]
    });
    if (result.error) throw result.error;
    return { status: result.status, text: readFileSync(output, "utf8") };
  } finally {
    closeSync(fd);
  }
}

it("binds a separate execution to the preview and only audits a matching review", () => {
  const cwd = mkdtempSync(join(tmpdir(), "ats-review-"));
  try {
    const preview = run(cwd, "demo");
    expect(preview.status, preview.text).toBe(0);
    const id = preview.text.match(/demo:execute -- --review ([a-f0-9]{64})/)?.[1];
    expect(id).toBeDefined();

    for (const args of [["--review", "0".repeat(64)], ["--review"]]) {
      const blocked = run(cwd, "execute-demo", ...args);
      expect(blocked.status).toBe(1);
      expect(blocked.text).toContain("Execution blocked");
    }
    expect(readdirSync(cwd)).toEqual(["console.txt"]);

    const success = run(cwd, "execute-demo", "--review", id!);
    expect(success.status, success.text).toBe(0);
    expect(success.text).toContain("Moved applications: 3");
    expect(success.text).toContain("Email drafts created: 3");
    const auditDir = join(cwd, "audit");
    const files = readdirSync(auditDir);
    expect(files).toHaveLength(1);
    const log = JSON.parse(readFileSync(join(auditDir, files[0]!), "utf8"));
    expect(log).toMatchObject({ reviewId: id, minimumScore: 80, totalActions: 6 });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

it("reports an audit failure without announcing success or replacing existing data", () => {
  const cwd = mkdtempSync(join(tmpdir(), "ats-audit-failure-"));
  try {
    const existing = join(cwd, "audit");
    writeFileSync(existing, "existing data");
    const result = run(cwd, "execute-demo");
    expect(result.status).toBe(1);
    expect(result.text).toContain("Audit logging failed");
    expect(result.text).not.toContain("Executed: yes");
    expect(readFileSync(existing, "utf8")).toBe("existing data");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
