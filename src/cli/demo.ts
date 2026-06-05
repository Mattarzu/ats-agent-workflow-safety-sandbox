import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { generatePipelineReport } from "../tools/generatePipelineReport.js";
import { buildMoveHighScoreCandidatesPlan } from "../workflow/planner.js";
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
}

console.log("");
console.log("No data was modified. This was a dry-run.");
console.log("Run npm run demo:execute to simulate approved execution.");
console.log("");
