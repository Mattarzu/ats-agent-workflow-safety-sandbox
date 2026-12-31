import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { WorkflowPlan } from "../domain/workflow.js";

export function fingerprint(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

// The CLI rebuilds the plan in a new process. Only the run ID and mode
// may differ between preview and execution.
export function getReviewId(plan: WorkflowPlan): string {
  const { workflowId, mode, ...review } = plan;
  return fingerprint(JSON.stringify(review));
}

// Plans predating minimumScore can only be checked against fields they captured.
// New plans must include all the evidence, even after a JSON round trip.
export function matchesReview(
  payload: Record<string, unknown>,
  current: Record<string, unknown>,
  requireAllFields: boolean
): boolean {
  return Object.entries(current).every(([key, value]) =>
    (!requireAllFields && !(key in payload)) || isDeepStrictEqual(payload[key], value)
  );
}
