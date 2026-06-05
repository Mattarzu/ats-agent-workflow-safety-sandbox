import type { Candidate } from "../domain/candidate.js";
import type { Job } from "../domain/job.js";

export function draftCandidateEmail(candidate: Candidate, job: Job): string {
  return [
    `Subject: Next step for your ${job.title} application`,
    "",
    `Hi ${candidate.fullName},`,
    "",
    `Thanks for applying to the ${job.title} role.`,
    "",
    "Your profile looks aligned with what the team is looking for, especially based on your experience with:",
    candidate.skills.slice(0, 4).map((skill) => `- ${skill}`).join("\n"),
    "",
    "The next step would be a technical interview focused on your previous projects, problem-solving approach, and practical backend/frontend experience.",
    "",
    "Best regards,",
    "Recruiting Team"
  ].join("\n");
}
