import { randomUUID } from "node:crypto";
import type { Candidate } from "../domain/candidate.js";
import type { Job } from "../domain/job.js";
import { canMoveToInterview, type Application } from "../domain/application.js";
import type { PlannedAction, WorkflowPlan } from "../domain/workflow.js";
import { draftCandidateEmail } from "../tools/draftCandidateEmail.js";
import { scoreCandidate } from "../tools/scoreCandidate.js";
import { fingerprint } from "./review.js";

type BuildPlanInput = {
  job: Job;
  candidates: Candidate[];
  applications: Application[];
  minimumScore: number;
};

export function buildMoveHighScoreCandidatesPlan(input: BuildPlanInput): WorkflowPlan {
  const { job, candidates, applications, minimumScore } = input;

  if (!Number.isFinite(minimumScore)) {
    throw new RangeError("Minimum score must be finite.");
  }

  const actions: PlannedAction[] = applications.flatMap((application) => {
    if (!canMoveToInterview(application, job.id)) {
      return [];
    }

    const candidate = candidates.find((item) => item.id === application.candidateId);

    if (!candidate) {
      return [];
    }

    const candidateScore = scoreCandidate(candidate, job);

    if (candidateScore.score < minimumScore) {
      return [];
    }

    const context = {
      applicationId: application.id,
      candidateId: candidate.id,
      candidateName: candidate.fullName,
      jobId: job.id,
      fromStage: application.stage
    };

    return [
      {
        id: `action_move_${application.id}`,
        type: "MOVE_APPLICATION",
        description: `Move ${candidate.fullName} from ${application.stage} to Interview`,
        risk: "medium",
        destructive: false,
        payload: {
          ...context,
          targetStage: "Interview",
          score: candidateScore.score,
          reasons: candidateScore.reasons,
          gaps: candidateScore.gaps
        }
      },
      {
        id: `action_email_${application.id}`,
        type: "DRAFT_EMAIL",
        description: `Draft interview invitation email for ${candidate.fullName}`,
        risk: "low",
        destructive: false,
        payload: {
          ...context,
          jobTitle: job.title,
          draftFingerprint: fingerprint(draftCandidateEmail(candidate, job))
        }
      }
    ];
  });

  return {
    workflowId: `wf_${Date.now()}_${randomUUID()}`,
    mode: "dry-run",
    title: "Move high-score candidates to Interview",
    actions,
    minimumScore,
    risk: actions.some((action) => action.risk === "medium") ? "medium" : "low",
    requiresHumanConfirmation: true
  };
}
