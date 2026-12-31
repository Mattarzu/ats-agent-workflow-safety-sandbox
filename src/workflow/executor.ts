import { canMoveToInterview, type Application } from "../domain/application.js";
import type { Candidate } from "../domain/candidate.js";
import type { Job } from "../domain/job.js";
import type { WorkflowPlan } from "../domain/workflow.js";
import { draftCandidateEmail } from "../tools/draftCandidateEmail.js";
import { scoreCandidate, type CandidateScore } from "../tools/scoreCandidate.js";
import { fingerprint, getReviewId, matchesReview } from "./review.js";
import { validateWorkflowPlan } from "./validator.js";

type ExecuteInput = {
  plan: WorkflowPlan;
  applications: Application[];
  candidates: Candidate[];
  job: Job;
  approved: boolean;
  reviewId?: string;
};

export type ExecutionResult = {
  executed: boolean;
  movedApplications: Application[];
  emailDrafts: string[];
  errors: string[];
};

function blocked(...errors: string[]): ExecutionResult {
  return { executed: false, movedApplications: [], emailDrafts: [], errors };
}

export function executeWorkflow(input: ExecuteInput): ExecutionResult {
  const { plan, applications, candidates, job, approved } = input;

  if (approved !== true) {
    return blocked("Workflow execution requires explicit approval.");
  }
  if (plan.mode !== "execute") {
    return blocked("Workflow execution requires execute mode.");
  }

  if (input.reviewId !== undefined && input.reviewId !== getReviewId(plan)) {
    return blocked("Plan differs from the reviewed workflow. Review a fresh plan.");
  }

  const validation = validateWorkflowPlan(plan);
  if (!validation.valid) {
    return blocked(...validation.errors);
  }
  if (plan.actions.length === 0) {
    return blocked("No actions to execute.");
  }

  // Resolve the entire plan against current data before producing any output.
  const { minimumScore } = plan;
  const requireAllFields = minimumScore !== undefined;
  const moves = new Map<string, Application>();
  const drafts = new Map<string, string>();
  const scores = new Map<string, CandidateScore>();
  const actionIds = new Set<string>();

  for (const { id, type, payload } of plan.actions) {
    if (actionIds.has(id)) {
      return blocked(`${id}: duplicate action ID.`);
    }
    actionIds.add(id);

    const application = applications.find((item) => item.id === payload?.applicationId);
    if (
      !application ||
      !canMoveToInterview(application, job.id) ||
      payload.jobId !== job.id ||
      payload.fromStage !== application.stage
    ) {
      return blocked(`${id}: missing, ineligible or stale application.`);
    }

    const candidate = candidates.find((item) => item.id === application.candidateId);
    if (!candidate || payload.candidateId !== candidate.id) {
      return blocked(`${id}: missing or mismatched candidate.`);
    }

    const current = scores.get(candidate.id) ?? scoreCandidate(candidate, job);
    scores.set(candidate.id, current);
    if (minimumScore !== undefined && current.score < minimumScore) {
      return blocked(`${id}: candidate is below the reviewed minimum score.`);
    }

    if (type === "MOVE_APPLICATION") {
      if (payload.targetStage !== "Interview" || moves.has(application.id)) {
        return blocked(`${id}: invalid or duplicate interview move.`);
      }
      const evidence = {
        candidateName: candidate.fullName,
        score: current.score,
        reasons: current.reasons,
        gaps: current.gaps
      };
      if (!matchesReview(payload, evidence, requireAllFields)) {
        return blocked(`${id}: stale candidate or scoring evidence.`);
      }
      moves.set(application.id, application);
    } else if (type === "DRAFT_EMAIL") {
      if (drafts.has(application.id)) {
        return blocked(`${id}: duplicate email draft.`);
      }
      const draft = draftCandidateEmail(candidate, job);
      const invitation = {
        candidateName: candidate.fullName,
        jobTitle: job.title,
        draftFingerprint: fingerprint(draft)
      };
      if (!matchesReview(payload, invitation, requireAllFields)) {
        return blocked(`${id}: stale interview invitation.`);
      }
      drafts.set(application.id, draft);
    } else {
      return blocked(`${id}: unsupported action.`);
    }
  }

  return {
    executed: true,
    movedApplications: Array.from(moves.values(), (app) => ({ ...app, stage: "Interview" })),
    emailDrafts: Array.from(drafts.values()),
    errors: []
  };
}
