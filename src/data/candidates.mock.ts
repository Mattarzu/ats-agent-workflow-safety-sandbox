import type { Candidate } from "../domain/candidate.js";

export const candidates: Candidate[] = [
  {
    id: "cand_ana_perez",
    fullName: "Ana Perez",
    email: "ana.perez@example.com",
    location: "Argentina",
    skills: ["typescript", "react", "node.js", "testing", "api"],
    yearsOfExperience: 2,
    salaryExpectationUsd: 30000,
    remotePreference: "remote",
    notes: [
      "Built internal dashboards with React and TypeScript.",
      "Has experience consuming REST APIs."
    ]
  },
  {
    id: "cand_luis_gomez",
    fullName: "Luis Gomez",
    email: "luis.gomez@example.com",
    location: "Colombia",
    skills: ["typescript", "react", "node.js", "postgresql", "automation", "api"],
    yearsOfExperience: 3,
    salaryExpectationUsd: 34000,
    remotePreference: "remote",
    notes: [
      "Worked on automation scripts for recruiting operations.",
      "Good backend fundamentals."
    ]
  },
  {
    id: "cand_carla_ruiz",
    fullName: "Carla Ruiz",
    email: "carla.ruiz@example.com",
    location: "Mexico",
    skills: ["typescript", "react", "api", "ai"],
    yearsOfExperience: 1,
    salaryExpectationUsd: 28000,
    remotePreference: "remote",
    notes: [
      "Junior profile with strong AI-assisted development interest.",
      "Good frontend portfolio."
    ]
  },
  {
    id: "cand_mario_silva",
    fullName: "Mario Silva",
    email: "mario.silva@example.com",
    location: "Chile",
    skills: ["html", "css", "wordpress"],
    yearsOfExperience: 1,
    salaryExpectationUsd: 24000,
    remotePreference: "hybrid",
    notes: [
      "Mainly CMS experience.",
      "Limited backend exposure."
    ]
  }
];
