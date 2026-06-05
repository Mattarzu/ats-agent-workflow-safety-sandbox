import { describe, expect, it } from "vitest";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { scoreCandidate } from "../tools/scoreCandidate.js";

describe("scoreCandidate", () => {
  it("returns a higher score for candidates matching required skills", () => {
    const job = jobs[0];
    const strongCandidate = candidates[0];

    if (!job || !strongCandidate) {
      throw new Error("Missing test fixture.");
    }

    const score = scoreCandidate(strongCandidate, job);

    expect(score.score).toBeGreaterThanOrEqual(80);
    expect(score.reasons.length).toBeGreaterThan(0);
  });

  it("returns gaps for missing required skills", () => {
    const job = jobs[0];
    const weakCandidate = candidates[3];

    if (!job || !weakCandidate) {
      throw new Error("Missing test fixture.");
    }

    const score = scoreCandidate(weakCandidate, job);

    expect(score.gaps.length).toBeGreaterThan(0);
  });
});
