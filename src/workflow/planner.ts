import type { Candidate } from "../domain/candidate.js";
import type { Job } from "../domain/job.js";
import type { Application } from "../domain/application.js";
import type { PlannedAction, WorkflowPlan } from "../domain/workflow.js";
import { scoreCandidate } from "../tools/scoreCandidate.js";

type BuildPlanInput = {
  job: Job;
  candidates: Candidate[];
  applications: Application[];
  minimumScore: number;
};

export function buildMoveHighScoreCandidatesPlan(input: BuildPlanInput): WorkflowPlan {
  const { job, candidates, applications, minimumScore } = input;

  const actions: PlannedAction[] = applications.flatMap((application) => {
    const candidate = candidates.find((item) => item.id === application.candidateId);

    if (!candidate) {
      return [];
    }

    const candidateScore = scoreCandidate(candidate, job);

    if (candidateScore.score < minimumScore) {
      return [];
    }

    if (application.stage === "Interview" || application.stage === "Offer") {
      return [];
    }

    return [
      {
        id: `action_move_${application.id}`,
        type: "MOVE_APPLICATION",
        description: `Move ${candidate.fullName} from ${application.stage} to Interview`,
        risk: "medium",
        destructive: false,
        payload: {
          applicationId: application.id,
          candidateId: candidate.id,
          candidateName: candidate.fullName,
          fromStage: application.stage,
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
          candidateId: candidate.id,
          candidateName: candidate.fullName,
          jobId: job.id,
          jobTitle: job.title
        }
      }
    ];
  });

  return {
    workflowId: `wf_${Date.now()}`,
    mode: "dry-run",
    title: "Move high-score candidates to Interview",
    actions,
    risk: actions.some((action) => action.risk === "medium") ? "medium" : "low",
    requiresHumanConfirmation: true
  };
}
