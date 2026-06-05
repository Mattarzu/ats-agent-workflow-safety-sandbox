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
