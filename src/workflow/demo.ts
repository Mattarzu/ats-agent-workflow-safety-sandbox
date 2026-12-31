import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { writeAuditLog } from "./auditLogger.js";
import { executeWorkflow, type ExecutionResult } from "./executor.js";
import { buildMoveHighScoreCandidatesPlan } from "./planner.js";

const job = jobs[0];
if (!job) throw new Error("No mock job found.");

export const demoData = { applications, candidates, job };
export const defaultMinimumScore = 80;

export function buildDemoPlan(minimumScore = defaultMinimumScore) {
  return buildMoveHighScoreCandidatesPlan({ ...demoData, minimumScore });
}

type DemoExecutionInput = {
  approved: boolean;
  reviewId: string | undefined;
  minimumScore?: number;
};

type DemoExecution =
  | { ok: true; result: ExecutionResult; auditPath: string }
  | { ok: false; reason: "blocked" | "audit"; message: string };

// Each entry point controls approval. Always rebuild from fixtures, revalidate
// the review and publish the log before returning a successful simulation.
export function executeDemo(input: DemoExecutionInput): DemoExecution {
  const { minimumScore, approved, reviewId } = input;
  const plan = { ...buildDemoPlan(minimumScore), mode: "execute" as const };
  const result = executeWorkflow({
    ...demoData,
    plan,
    approved,
    ...(reviewId !== undefined && { reviewId })
  });
  if (!result.executed) {
    return { ok: false, reason: "blocked", message: result.errors.join("\n") };
  }

  try {
    return { ok: true, result, auditPath: writeAuditLog(plan, reviewId) };
  } catch (error) {
    return { ok: false, reason: "audit", message: error instanceof Error ? error.message : String(error) };
  }
}
