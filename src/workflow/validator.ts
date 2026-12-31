import type { WorkflowPlan } from "../domain/workflow.js";

export type ValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
};

export function validateWorkflowPlan(plan: WorkflowPlan): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (plan.minimumScore !== undefined && !Number.isFinite(plan.minimumScore)) {
    errors.push("Minimum score must be finite.");
  }

  if (plan.actions.length === 0) {
    warnings.push("No actions were generated.");
  }

  const destructiveActions = plan.actions.filter((action) => action.destructive);

  if (destructiveActions.length > 0 && !plan.requiresHumanConfirmation) {
    errors.push("Destructive actions require human confirmation.");
  }

  const highRiskActions = plan.actions.filter((action) => action.risk === "high");

  if (highRiskActions.length > 0) {
    warnings.push("High-risk actions detected.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}
