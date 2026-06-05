export type Candidate = {
  id: string;
  fullName: string;
  email: string;
  location: string;
  skills: string[];
  yearsOfExperience: number;
  salaryExpectationUsd: number;
  remotePreference: "remote" | "hybrid" | "onsite";
  notes: string[];
};
