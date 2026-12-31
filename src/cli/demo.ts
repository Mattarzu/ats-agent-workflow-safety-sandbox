import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { generatePipelineReport } from "../tools/generatePipelineReport.js";
import { buildMoveHighScoreCandidatesPlan } from "../workflow/planner.js";
import { getReviewId } from "../workflow/review.js";
import { validateWorkflowPlan } from "../workflow/validator.js";

const job = jobs[0];

if (!job) {
  throw new Error("No mock job found.");
}

const plan = buildMoveHighScoreCandidatesPlan({
  job,
  candidates,
  applications,
  minimumScore: 80
});

const validation = validateWorkflowPlan(plan);
const pipelineReport = generatePipelineReport(applications);

console.log("");
console.log("ATS Agent Workflow Safety Sandbox");
console.log("================================");
console.log("");
console.log(`Job: ${job.title}`);
console.log("");
console.log("Current pipeline:");
for (const [stage, count] of Object.entries(pipelineReport)) {
  console.log(`- ${stage}: ${count}`);
}
console.log("");
console.log(`Workflow: ${plan.title}`);
console.log(`Minimum score: ${plan.minimumScore}`);
console.log(`Mode: ${plan.mode}`);
console.log(`Risk level: ${plan.risk}`);
console.log(`Human confirmation required: ${plan.requiresHumanConfirmation ? "yes" : "no"}`);
console.log("");
console.log("Validation:");
console.log(`- Valid: ${validation.valid ? "yes" : "no"}`);

for (const warning of validation.warnings) {
  console.log(`- Warning: ${warning}`);
}

for (const error of validation.errors) {
  console.log(`- Error: ${error}`);
}

console.log("");
console.log("Planned actions:");

for (const action of plan.actions) {
  console.log(`- [${action.risk}] ${action.description}`);
  if (action.type === "MOVE_APPLICATION") {
    console.log(`  Score: ${action.payload.score}`);
  }
}

console.log("");
console.log("No data was modified. This was a dry-run.");
if (validation.valid && plan.actions.length > 0) {
  console.log("To simulate this plan after review, run:");
  console.log(`npm run demo:execute -- --review ${getReviewId(plan)}`);
}
console.log("");
