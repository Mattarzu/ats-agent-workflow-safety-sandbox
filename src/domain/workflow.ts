export type WorkflowActionType =
  | "MOVE_APPLICATION"
  | "DRAFT_EMAIL"
  | "GENERATE_REPORT";

export type WorkflowRisk = "low" | "medium" | "high";

export type PlannedAction = {
  id: string;
  type: WorkflowActionType;
  description: string;
  risk: WorkflowRisk;
  destructive: boolean;
  payload: Record<string, unknown>;
};

export type WorkflowPlan = {
  workflowId: string;
  mode: "dry-run" | "execute";
  title: string;
  actions: PlannedAction[];
  minimumScore?: number;
  risk: WorkflowRisk;
  requiresHumanConfirmation: boolean;
};
