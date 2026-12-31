import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { executeWorkflow } from "../workflow/executor.js";
import { buildMoveHighScoreCandidatesPlan } from "../workflow/planner.js";
import { writeAuditLog } from "../workflow/auditLogger.js";

const job = jobs[0];

if (!job) {
  throw new Error("No mock job found.");
}

const dryRunPlan = buildMoveHighScoreCandidatesPlan({
  job,
  candidates,
  applications,
  minimumScore: 80
});

const executePlan = {
  ...dryRunPlan,
  mode: "execute" as const
};

const [flag, reviewId, ...extra] = process.argv.slice(2);
if (flag !== undefined && (flag !== "--review" || !reviewId || extra.length > 0)) {
  console.error("Execution blocked: expected --review <plan ID>. Run npm run demo to review the plan.");
  process.exit(1);
}

const result = executeWorkflow({
  plan: executePlan,
  applications,
  candidates,
  job,
  ...(reviewId !== undefined && { reviewId }),
  approved: true
});

if (!result.executed) {
  console.error("Execution blocked:", result.errors.join("\n"));
  process.exit(1);
}

let auditPath: string;
try {
  auditPath = writeAuditLog(executePlan, reviewId);
} catch (error) {
  console.error("Audit logging failed:", error instanceof Error ? error.message : error);
  process.exit(1);
}

console.log("");
console.log("ATS Agent Workflow Safety Sandbox");
console.log("================================");
console.log("");
console.log("Workflow approved.");
console.log("");
console.log(`Executed: ${result.executed ? "yes" : "no"}`);
console.log(`Moved applications: ${result.movedApplications.length}`);
console.log(`Email drafts created: ${result.emailDrafts.length}`);
console.log(`Audit log: ${auditPath}`);
console.log("");

if (result.emailDrafts.length > 0) {
  console.log("Sample email draft:");
  console.log("-------------------");
  console.log(result.emailDrafts[0]);
  console.log("");
}
