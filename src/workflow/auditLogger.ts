import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { WorkflowPlan } from "../domain/workflow.js";

export function writeAuditLog(plan: WorkflowPlan, reviewId?: string): string {
  const auditDir = join(process.cwd(), "audit");
  mkdirSync(auditDir, { recursive: true });

  const filePath = join(auditDir, `${plan.workflowId}.json`);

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

  writeFileSync(filePath, JSON.stringify(payload, null, 2), "utf-8");

  return filePath;
}
