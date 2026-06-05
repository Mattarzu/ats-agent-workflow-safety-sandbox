import type { Job } from "../domain/job.js";

export const jobs: Job[] = [
  {
    id: "job_software_engineer_jr",
    title: "Junior Software Engineer",
    requiredSkills: ["typescript", "react", "node.js", "api"],
    preferredSkills: ["testing", "postgresql", "automation", "ai"],
    maxSalaryUsd: 36000,
    remotePolicy: "remote"
  }
];
