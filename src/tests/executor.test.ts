import { describe, expect, it } from "vitest";
import { applications } from "../data/applications.mock.js";
import { candidates } from "../data/candidates.mock.js";
import { jobs } from "../data/jobs.mock.js";
import { executeWorkflow } from "../workflow/executor.js";
import { buildMoveHighScoreCandidatesPlan } from "../workflow/planner.js";

function executionInput() {
  const job = jobs[0];
  if (!job) throw new Error("Missing test fixture.");

  const data = { job, candidates, applications };
  const plan = buildMoveHighScoreCandidatesPlan({ ...data, minimumScore: 80 });
  plan.mode = "execute";
  return { ...data, plan, approved: true };
}

function expectBlocked(input: ReturnType<typeof executionInput>, reason: string) {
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
