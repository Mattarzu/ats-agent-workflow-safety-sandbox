import { relative } from "node:path";
import { buildDemoPlan, defaultMinimumScore, executeDemo } from "../workflow/demo.js";
import { getReviewId } from "../workflow/review.js";
import { validateWorkflowPlan } from "../workflow/validator.js";

export const reviewPattern = /^[a-f0-9]{64}$/;
const previewName = "run_workflow_dry_run";
const executeName = "execute_approved_workflow";

export const tools = [
  {
    name: previewName,
    description: "Preview interview moves and draft invitations. Only the latest preview can be executed.",
    inputSchema: {
      type: "object",
      properties: {
        minimumScore: { type: "number", minimum: 0, maximum: 100, default: defaultMinimumScore }
      },
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: executeName,
    description: "Simulate the latest preview once and write an audit record. Requires host approval at startup.",
    inputSchema: {
      type: "object",
      properties: { reviewId: { type: "string", pattern: reviewPattern.source } },
      required: ["reviewId"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
  }
];

function success(data: Record<string, unknown>) {
  return { result: { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data } };
}

function failed(text: string) {
  return { result: { isError: true, content: [{ type: "text", text }] } };
}

export function createToolHandler(approvedReviewId?: string) {
  let latest: { reviewId: string; minimumScore: number } | undefined;

  return (name: string, args: Record<string, unknown>) => {
    if (name === previewName) {
      latest = undefined;
      const { minimumScore = defaultMinimumScore } = args;
      if (Object.keys(args).some((key) => key !== "minimumScore") ||
          typeof minimumScore !== "number" || !Number.isFinite(minimumScore) ||
          minimumScore < 0 || minimumScore > 100) {
        return { error: { code: -32602, message: "Expected only an optional minimumScore from 0 to 100." } };
      }
      const plan = buildDemoPlan(minimumScore);
      const validation = validateWorkflowPlan(plan);
      const reviewId = getReviewId(plan);
      if (validation.valid && plan.actions.length > 0) latest = { reviewId, minimumScore };
      return success({ plan, validation, reviewId });
    }

    if (name !== executeName) {
      return { error: { code: -32602, message: "Unknown tool." } };
    }
    const { reviewId } = args;
    if (Object.keys(args).length !== 1 || typeof reviewId !== "string" || !reviewPattern.test(reviewId)) {
      return { error: { code: -32602, message: "Expected only a valid reviewId." } };
    }
    if (!latest || latest.reviewId !== reviewId) {
      return failed("Preview this non-empty plan again before execution.");
    }
    if (approvedReviewId !== reviewId) {
      return failed("No unused host approval for this review.");
    }

    // Consume before any side effect. A failed write can have an uncertain outcome.
    approvedReviewId = undefined;
    const execution = executeDemo({ ...latest, approved: true });
    if (!execution.ok) {
      return failed(execution.reason === "audit" ? "Audit logging failed." : execution.message);
    }
    return success({
      reviewId,
      movedApplications: execution.result.movedApplications.length,
      emailDrafts: execution.result.emailDrafts.length,
      auditLog: relative(process.cwd(), execution.auditPath)
    });
  };
}
