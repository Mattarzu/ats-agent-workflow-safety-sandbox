export type ApplicationStage =
  | "Applied"
  | "Screening"
  | "Interview"
  | "Offer"
  | "Rejected";

export type Application = {
  id: string;
  candidateId: string;
  jobId: string;
  stage: ApplicationStage;
};

export function canMoveToInterview(application: Application, jobId: string): boolean {
  return application.jobId === jobId &&
    (application.stage === "Applied" || application.stage === "Screening");
}
