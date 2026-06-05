import { describe, expect, it } from "vitest";
import { validateWorkflowPlan } from "../workflow/validator.js";

describe("workflow validator", () => {
  it("rejects destructive actions without human confirmation", () => {
    const result = validateWorkflowPlan({
      workflowId: "wf_test",
      mode: "dry-run",
      title: "Unsafe workflow",
      risk: "high",
      requiresHumanConfirmation: false,
      actions: [
        {
          id: "action_1",
          type: "MOVE_APPLICATION",
          description: "Unsafe destructive action",
          risk: "high",
          destructive: true,
          payload: {}
        }
      ]
    });

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
