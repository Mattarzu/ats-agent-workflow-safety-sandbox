import { describe, expect, it } from "vitest";
import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { executeWorkflow } from "../workflow/executor.js";
import { buildMoveHighScoreCandidatesPlan } from "../workflow/planner.js";
import { getReviewId } from "../workflow/review.js";

function executionInput() {
  const job = jobs[0];
  if (!job) throw new Error("Missing test fixture.");

  const data = { job, candidates, applications };
  const plan = buildMoveHighScoreCandidatesPlan({ ...data, minimumScore: 80 });
  plan.mode = "execute";
  return { ...data, plan, approved: true };
}

function expectBlocked(input: Parameters<typeof executeWorkflow>[0], reason: string) {
  expect(executeWorkflow(input)).toEqual({
    executed: false,
    movedApplications: [],
    emailDrafts: [],
    errors: expect.arrayContaining([expect.stringContaining(reason)])
  });
}

describe("workflow executor", () => {
  it("does not execute without explicit approval", () => {
    expectBlocked({ ...executionInput(), approved: false }, "explicit approval");
  });

  it("does not execute a dry-run even with approval", () => {
    const input = executionInput();
    input.plan.mode = "dry-run";
    expectBlocked(input, "execute mode");
  });

  it("does not report an empty run as successful", () => {
    const input = executionInput();
    input.plan.actions = [];
    expectBlocked(input, "No actions");
  });

  it("simulates approved execution without changing the applications", () => {
    const input = executionInput();
    const before = structuredClone(input.applications);
    const result = executeWorkflow(input);
    expect(result.executed).toBe(true);
    expect(result.movedApplications.map((item) => item.stage)).toEqual([
      "Interview", "Interview", "Interview"
    ]);
    expect(result.emailDrafts).toHaveLength(3);
    expect(input.applications).toEqual(before);
  });

  it("revalidates the plan even with approval", () => {
    const input = executionInput();
    input.plan.requiresHumanConfirmation = false;
    input.plan.actions[0]!.destructive = true;
    expectBlocked(input, "Destructive actions require human confirmation");
  });

  it("rejects a stale stage even when the new stage is eligible", () => {
    const input = executionInput();
    input.applications = applications.map((app) =>
      app.id === "app_002" ? { ...app, stage: "Screening" } : app
    );
    expectBlocked(input, "action_move_app_002");
  });

  it.each([
    { applicationId: "missing" },
    { applicationId: ["app_001"] },
    { candidateId: "cand_luis_gomez" },
    { jobId: "another_job" },
    { targetStage: "Offer" }
  ])("rejects a mismatched move: %o", (changes) => {
    const input = executionInput();
    const move = input.plan.actions[0]!;
    Object.assign(move.payload, changes);
    expectBlocked(input, move.id);
  });

  it("rejects a draft for another candidate without returning earlier results", () => {
    const input = executionInput();
    const draft = input.plan.actions.at(-1)!;
    draft.payload.candidateId = "cand_mario_silva";
    expectBlocked(input, draft.id);
  });

  it("rejects a missing candidate instead of skipping the draft", () => {
    const input = executionInput();
    input.candidates = candidates.filter((candidate) => candidate.id !== "cand_carla_ruiz");
    expectBlocked(input, "missing or mismatched candidate");
  });

  it("rejects duplicate IDs across different actions", () => {
    const input = executionInput();
    input.plan.actions[1]!.id = input.plan.actions[0]!.id;
    expectBlocked(input, "duplicate action ID");
  });

  it.each(["MOVE_APPLICATION", "DRAFT_EMAIL"])("rejects a repeated %s with a new ID", (type) => {
    const input = executionInput();
    const action = input.plan.actions.find((item) => item.type === type)!;
    input.plan.actions.push({ ...action, id: "repeat" });
    expectBlocked(input, "repeat");
  });

  it("does not silently skip unsupported actions", () => {
    const input = executionInput();
    const action = input.plan.actions.at(-1)!;
    action.type = "GENERATE_REPORT";
    expectBlocked(input, action.id);
  });
});

describe("interview review against current data", () => {
  it("blocks the whole run if the last candidate no longer qualifies", () => {
    const input = structuredClone(executionInput());
    input.candidates[2]!.skills = ["html"];
    expectBlocked(input, "action_move_app_003");
  });

  it("rechecks the actual threshold, including for draft-only actions", () => {
    const input = structuredClone(executionInput());
    input.plan.actions = [input.plan.actions.at(-1)!];
    input.job.maxSalaryUsd = 27000;
    expectBlocked(input, "action_email_app_003");
  });

  it("detects a change in the reasons even when the score stays capped at 100", () => {
    const input = structuredClone(executionInput());
    input.job.maxSalaryUsd = 32000;
    expectBlocked(input, "action_move_app_002");
  });

  it("detects different missing skills with the same score and match counts", () => {
    const input = structuredClone(executionInput());
    input.candidates[2]!.skills = ["typescript", "react", "node.js", "ai"];
    expectBlocked(input, "action_move_app_003");
  });

  it("rejects a changed invitation even when the scoring evidence is unchanged", () => {
    const input = structuredClone(executionInput());
    input.candidates[2]!.skills.reverse();
    expectBlocked(input, "action_email_app_003");
  });

  it("ignores unrelated changes and accepts a score exactly at the planned minimum", () => {
    const input = structuredClone(executionInput());
    input.plan = buildMoveHighScoreCandidatesPlan({ ...input, minimumScore: 81 });
    input.plan.mode = "execute";
    input.candidates[2]!.notes.push("Follow up tomorrow");
    input.candidates[3]!.skills.push("react");
    expect(executeWorkflow(input).movedApplications).toHaveLength(3);
  });

  it("rejects missing evidence on a newly planned action", () => {
    const input = executionInput();
    delete input.plan.actions.at(-1)!.payload.draftFingerprint;
    expectBlocked(input, "action_email_app_003");
  });

  it("revalidates the evidence in older plans without a stored threshold", () => {
    const input = structuredClone(executionInput());
    delete input.plan.minimumScore;
    for (const action of input.plan.actions) delete action.payload.draftFingerprint;
    expect(executeWorkflow(input).executed).toBe(true);
    input.candidates[2]!.skills = [];
    expectBlocked(input, "action_move_app_003");
  });
});

describe("approval of a specific preview", () => {
  it("blocks a rebuilt plan that now includes an extra qualifying candidate", () => {
    const input = structuredClone(executionInput());
    const reviewId = getReviewId(input.plan);
    input.candidates[3]!.skills = [...input.candidates[0]!.skills];
    input.plan = buildMoveHighScoreCandidatesPlan({ ...input, minimumScore: 80 });
    input.plan.mode = "execute";
    expect(input.plan.actions).toHaveLength(8);
    expectBlocked({ ...input, reviewId }, "reviewed workflow");
  });

  it("binds the threshold even when the same candidates qualify", () => {
    const input = executionInput();
    const reviewId = getReviewId(input.plan);
    input.plan.minimumScore = 81;
    expectBlocked({ ...input, reviewId }, "reviewed workflow");
  });

  it("still requires approval and live checks when the review ID matches", () => {
    const input = structuredClone(executionInput());
    const reviewId = getReviewId(input.plan);
    expectBlocked({ ...input, reviewId, approved: false }, "explicit approval");
    input.job.title = "Senior Software Engineer";
    expectBlocked({ ...input, reviewId }, "action_email_app_001");
  });

  it("rejects non-finite thresholds at planning and execution", () => {
    const input = executionInput();
    expect(() => buildMoveHighScoreCandidatesPlan({ ...input, minimumScore: NaN })).toThrow(RangeError);
    input.plan.minimumScore = NaN;
    expectBlocked(input, "Minimum score must be finite");
  });
});
