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
});
