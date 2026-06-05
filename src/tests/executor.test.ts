import { describe, expect, it } from "vitest";
import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { executeWorkflow } from "../workflow/executor.js";
import { buildMoveHighScoreCandidatesPlan } from "../workflow/planner.js";

describe("workflow executor", () => {
  it("does not execute without explicit approval", () => {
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

    const result = executeWorkflow({
      plan,
      applications,
      candidates,
      job,
      approved: false
    });

    expect(result.executed).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("simulates approved execution", () => {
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

    const result = executeWorkflow({
      plan,
      applications,
      candidates,
      job,
      approved: true
    });

    expect(result.executed).toBe(true);
    expect(result.movedApplications.length).toBeGreaterThan(0);
    expect(result.emailDrafts.length).toBeGreaterThan(0);
  });
});
