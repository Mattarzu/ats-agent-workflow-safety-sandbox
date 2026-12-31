# ATS Agent Workflow Safety Sandbox

## License

Este proyecto se distribuye bajo la [Apache License 2.0](LICENSE). Los nombres y logotipos no están incluidos en esa licencia; ver [marcas](TRADEMARKS.md).

Las versiones anteriores conservan su licencia previa (MIT). Desde este cambio, el proyecto se publica bajo Apache-2.0. / Earlier versions remain under their previous license (MIT); from this change onward, the project is licensed under Apache-2.0.

A portfolio project focused on safe AI-agent workflow execution for ATS-style operations.

## Why I built this

The original task was to install Cursor, add the Claude Code and Codex extensions, create a public GitHub repository, document the setup and share the README.

I decided to go one step further and build a small technical demo aligned with safe AI-assisted workflow automation.

This project simulates how an AI agent could operate ATS workflows through MCP/API-like tools while keeping critical safeguards in place:

- dry-run mode
- validation
- human confirmation
- audit logging
- typed workflow actions
- controlled execution
- automated tests

## Requested setup

### Tools installed

- Cursor IDE
- Claude Code extension for Cursor
- Codex extension for Cursor
- Git
- GitHub
- Node.js
- TypeScript
- Vitest

### Steps completed

- Installed Cursor IDE.
- Added Claude Code extension.
- Added Codex extension.
- Created a public-ready GitHub repository.
- Opened the repository in Cursor.
- Created this README.
- Built an extra AI-agent workflow sandbox demo.
- Added tests and audit logging.
- Documented problems, solutions and design decisions.

## Demo concept

This demo models how AI-assisted tools can safely operate structured workflow systems without directly mutating data by default.

This demo models a simplified ATS workflow:

1. Load mock jobs, candidates and applications.
2. Score candidates against a job.
3. Generate a dry-run workflow plan.
4. Validate the plan.
5. Require human confirmation.
6. Execute approved actions.
7. Write an audit log.

## Main workflow

The demo workflow is:

> Move high-score candidates to the Interview stage and draft personalized interview invitation emails.

The workflow does not modify data during dry-run mode.

Run `npm run demo` to preview the plan and `npm run demo:execute` to simulate approval offline. The executor requires both `mode: "execute"` and `approved: true`. It checks every action against the current job, candidate and application stage (Applied or Screening). If any action is stale, duplicated or unsupported, the whole run stops without moves, drafts or a success log. Generate and review a fresh plan before retrying.

## Commands

Install dependencies:

```bash
npm install
Run type checking:

npm run typecheck

Run the dry-run demo:

npm run demo

Run the approved execution simulation:

npm run demo:execute

Run tests:

npm test
Expected dry-run output
ATS Agent Workflow Safety Sandbox
================================

Job: Junior Software Engineer

Current pipeline:
- Screening: 2
- Applied: 2

Workflow: Move high-score candidates to Interview
Mode: dry-run
Risk level: medium
Human confirmation required: yes

Validation:
- Valid: yes

Planned actions:
- [medium] Move Ana Perez from Screening to Interview
- [low] Draft interview invitation email for Ana Perez
- [medium] Move Luis Gomez from Applied to Interview
- [low] Draft interview invitation email for Luis Gomez
- [medium] Move Carla Ruiz from Screening to Interview
- [low] Draft interview invitation email for Carla Ruiz

No data was modified. This was a dry-run.
Project structure
src/
  cli/
    demo.ts
    execute-demo.ts
  data/
    applications.mock.ts
    candidates.mock.ts
    jobs.mock.ts
  domain/
    application.ts
    candidate.ts
    job.ts
    workflow.ts
  tools/
    draftCandidateEmail.ts
    generatePipelineReport.ts
    scoreCandidate.ts
  workflow/
    auditLogger.ts
    executor.ts
    planner.ts
    validator.ts
  tests/
    executor.test.ts
    planner.test.ts
    scoringEngine.test.ts
    validator.test.ts

docs/
  cursor-claude-codex-setup.md
  mcp-tool-design.md
  problems-and-solutions.md
  workflow-safety.md

audit/
  .gitkeep
Safety design

The project separates workflow planning from workflow execution.

The planner can generate proposed actions, but execution requires explicit approval.

This mirrors a production concern with AI agents: agents should not directly mutate important recruiting data without validation, traceability and human oversight.

Current features
Mock ATS data.
Candidate scoring.
Pipeline report.
MCP-like tool layer.
Workflow planner.
Dry-run mode.
Workflow validator.
Human confirmation requirement.
Approved execution simulation.
Audit log writer.
Unit tests.
Problems and solutions
Problem 1: Avoiding unsafe automatic execution

I separated dry-run planning from execution. The first command only shows proposed actions. The second command simulates approved execution.

Problem 2: Making the demo relevant without external API credentials

I used mock ATS data and designed the tool layer as an adapter-like architecture. This keeps the demo self-contained while showing how it could later connect to a real ATS API.

Problem 3: Making AI-agent actions auditable

I added an audit logger that writes workflow metadata, risk level and planned actions to a JSON file.

Problem 4: Keeping the scope realistic

I avoided building a full ATS clone. The goal is to demonstrate safe AI-agent workflow design, not recreate a full recruiting platform.

Future improvements
Add a real MCP server wrapper.
Add a REST API adapter.
Add a lightweight React dashboard.
Add OAuth-style user permissions.
Add role-based workflow policies.
Add webhook simulation.
Add candidate communication templates.
Add integration tests for multi-step workflows.
Author

Matias Mercado
