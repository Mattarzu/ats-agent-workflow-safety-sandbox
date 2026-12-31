import { describe, expect, it } from "vitest";
import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { buildMoveHighScoreCandidatesPlan } from "../workflow/planner.js";

describe("workflow planner", () => {
  it("builds a dry-run plan with human confirmation required", () => {
    const job = jobs[0];

    if (!job) {
      throw new Error("Missing test fixture.");
    }

    const plan = buildMoveHighScoreCandidatesPlan({
      job,
      candidates,
      applications,
      minimumScore: 80
    });

    expect(plan.mode).toBe("dry-run");
    expect(plan.requiresHumanConfirmation).toBe(true);
    expect(plan.actions.length).toBeGreaterThan(0);
  });

  it("only plans interviews for eligible applications to the selected job", () => {
    const job = jobs[0];
    const application = applications[0];
    if (!job || !application) throw new Error("Missing test fixture.");

    const plan = buildMoveHighScoreCandidatesPlan({
      job,
      candidates,
      applications: [
        application,
        { ...application, id: "other", jobId: "another_job" },
        { ...application, id: "closed", stage: "Rejected" },
        { ...application, id: "later", stage: "Offer" },
        { ...application, id: "current", stage: "Interview" }
      ],
      minimumScore: 80
    });

    expect(plan.actions).toHaveLength(2);
    for (const action of plan.actions) {
      expect(action.payload).toMatchObject({
        jobId: job.id,
        applicationId: application.id,
        candidateId: application.candidateId,
        fromStage: application.stage
      });
    }
  });
});
