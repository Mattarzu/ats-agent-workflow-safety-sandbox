import type { Application } from "../domain/application.js";

export function generatePipelineReport(applications: Application[]): Record<string, number> {
  return applications.reduce<Record<string, number>>((accumulator, application) => {
    accumulator[application.stage] = (accumulator[application.stage] ?? 0) + 1;
    return accumulator;
  }, {});
}
