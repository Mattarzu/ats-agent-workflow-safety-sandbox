import { randomUUID } from "node:crypto";
import { closeSync, fsyncSync, linkSync, lstatSync, mkdirSync, openSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { WorkflowPlan } from "../domain/workflow.js";

// A hard link publishes the complete file atomically without replacing an
// existing entry, even if another process wins the same name concurrently.
function publishRecord(pending: string, path: string, retryPath: string): string {
  try {
    linkSync(pending, path);
    return path;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    linkSync(pending, retryPath);
    return retryPath;
  }
}

export function writeAuditLog(plan: WorkflowPlan, reviewId?: string): string {
  const auditDir = join(process.cwd(), "audit");
  mkdirSync(auditDir, { recursive: true });
  if (!lstatSync(auditDir).isDirectory()) {
    throw new Error("Expected a real audit directory.");
  }

  const payload = {
    timestamp: new Date().toISOString(),
    workflowId: plan.workflowId,
    reviewId,
    minimumScore: plan.minimumScore,
    title: plan.title,
    mode: plan.mode,
    risk: plan.risk,
    requiresHumanConfirmation: plan.requiresHumanConfirmation,
    totalActions: plan.actions.length,
    actions: plan.actions
  };

  const recordId = randomUUID();
  const pending = join(auditDir, `.pending-${recordId}`);
  // Keep custom IDs in the payload, but reserve room for the suffix and
  // use a generated filename if the ID is not a portable filename component.
  const stem = /^[\w.-]{1,200}$/.test(plan.workflowId) ? plan.workflowId : `wf_${recordId}`;
  const fd = openSync(pending, "wx", 0o600);
  try {
    try {
      writeFileSync(fd, JSON.stringify(payload, null, 2), "utf8");
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    return publishRecord(
      pending,
      join(auditDir, `${stem}.json`),
      join(auditDir, `${stem}_${recordId}.json`)
    );
  } finally {
    unlinkSync(pending);
  }
}
