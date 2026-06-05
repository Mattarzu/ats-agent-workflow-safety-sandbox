import type { Application } from "../domain/application.js";
import type { Candidate } from "../domain/candidate.js";
import type { Job } from "../domain/job.js";
import type { WorkflowPlan } from "../domain/workflow.js";
import { draftCandidateEmail } from "../tools/draftCandidateEmail.js";

type ExecuteInput = {
  plan: WorkflowPlan;
  applications: Application[];
  candidates: Candidate[];
  job: Job;
  approved: boolean;
};

export type ExecutionResult = {
  executed: boolean;
  movedApplications: Application[];
  emailDrafts: string[];
  errors: string[];
};

export function executeWorkflow(input: ExecuteInput): ExecutionResult {
  const { plan, applications, candidates, job, approved } = input;

  if (!approved) {
    return {
      executed: false,
      movedApplications: [],
      emailDrafts: [],
      errors: ["Workflow execution requires explicit approval."]
    };
  }

  const movedApplications: Application[] = [];
  const emailDrafts: string[] = [];

  for (const action of plan.actions) {
    if (action.type === "MOVE_APPLICATION") {
      const applicationId = String(action.payload.applicationId);
      const application = applications.find((item) => item.id === applicationId);

      if (!application) {
        continue;
      }

      movedApplications.push({
        ...application,
        stage: "Interview"
      });
    }

    if (action.type === "DRAFT_EMAIL") {
      const candidateId = String(action.payload.candidateId);
      const candidate = candidates.find((item) => item.id === candidateId);

      if (!candidate) {
        continue;
      }

      emailDrafts.push(draftCandidateEmail(candidate, job));
    }
  }

  return {
    executed: true,
    movedApplications,
    emailDrafts,
    errors: []
  };
}
