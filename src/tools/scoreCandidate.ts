import type { Candidate } from "../domain/candidate.js";
import type { Job } from "../domain/job.js";

export type CandidateScore = {
  candidateId: string;
  score: number;
  reasons: string[];
  gaps: string[];
};

export function scoreCandidate(candidate: Candidate, job: Job): CandidateScore {
  const candidateSkills = new Set(
    candidate.skills.map((skill) => skill.toLowerCase())
  );

  const matchedRequired = job.requiredSkills.filter((skill) =>
    candidateSkills.has(skill.toLowerCase())
  );

  const matchedPreferred = job.preferredSkills.filter((skill) =>
    candidateSkills.has(skill.toLowerCase())
  );

  const missingRequired = job.requiredSkills.filter(
    (skill) => !candidateSkills.has(skill.toLowerCase())
  );

  let score = 0;

  score += matchedRequired.length * 18;
  score += matchedPreferred.length * 7;

  if (candidate.remotePreference === job.remotePolicy) {
    score += 10;
  }

  if (candidate.salaryExpectationUsd <= job.maxSalaryUsd) {
    score += 10;
  }

  if (candidate.yearsOfExperience >= 2) {
    score += 8;
  }

  score = Math.min(score, 100);

  const reasons = [
    `${matchedRequired.length}/${job.requiredSkills.length} required skills matched`,
    `${matchedPreferred.length}/${job.preferredSkills.length} preferred skills matched`,
    candidate.remotePreference === job.remotePolicy
      ? "Remote preference matches job policy"
      : "Remote preference does not fully match job policy",
    candidate.salaryExpectationUsd <= job.maxSalaryUsd
      ? "Salary expectation is within range"
      : "Salary expectation is above range"
  ];

  return {
    candidateId: candidate.id,
    score,
    reasons,
    gaps: missingRequired
  };
}
