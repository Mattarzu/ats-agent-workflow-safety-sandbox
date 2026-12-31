import { executeDemo } from "../workflow/demo.js";

const [flag, reviewId, ...extra] = process.argv.slice(2);
if (flag !== undefined && (flag !== "--review" || !reviewId || extra.length > 0)) {
  console.error("Execution blocked: expected --review <plan ID>. Run npm run demo to review the plan.");
  process.exit(1);
}

const execution = executeDemo({ approved: true, reviewId });
if (!execution.ok) {
  const label = execution.reason === "audit" ? "Audit logging failed:" : "Execution blocked:";
  console.error(label, execution.message);
  process.exit(1);
}

const { result, auditPath } = execution;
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
