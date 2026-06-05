export type Job = {
  id: string;
  title: string;
  requiredSkills: string[];
  preferredSkills: string[];
  maxSalaryUsd: number;
  remotePolicy: "remote" | "hybrid" | "onsite";
};
