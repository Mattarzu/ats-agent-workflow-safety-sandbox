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

Run `npm run demo` to preview the actions and scores. After review, copy the printed command `npm run demo:execute -- --review <id>`. It rebuilds the plan offline and stops if the threshold, ordered actions, invitation text or other reviewed details changed. The review ID ignores the workflow ID and mode. It detects changes but does not authenticate the reviewer. The audit log records the threshold and, when supplied, the review ID. Running `npm run demo:execute` without arguments still simulates approval of a fresh plan.

The executor requires `mode: "execute"` and `approved: true`. Callers can pass `getReviewId(preview)` as `reviewId` to bind approval to a specific plan. The executor checks the current job, candidate and stage (Applied or Screening), recalculates scores, reasons and missing skills, and compares invitation fingerprints without logging email bodies. Older plans are checked against the fields they contain. A stale, duplicate or unsupported action blocks the entire run without moves, drafts or a success log. Review a fresh plan before retrying.

### Local MCP server

Start `npm run --silent mcp` in the project directory for a preview-only stdio session. The two tools simulate the same workflow as the CLI. A human can authorize one execution attempt by starting a new session with `npm run --silent mcp -- --approve-review <id>`. Preview the plan again in that session before calling the execution tool. See [MCP tools and approval](docs/mcp-tool-design.md) for client setup and limits.

### Audit history

Each run gets a timestamp and UUID in its workflow ID. For these IDs the first record uses `audit/<workflowId>.json`. Repeated writes with the same ID keep the original file and add a unique suffix to the new filename. Long or nonportable custom IDs are kept in the JSON with a generated filename. Use the path printed by the CLI or returned by `writeAuditLog`.

The logger writes and syncs a temporary file before publishing it with a hard link. This requires a filesystem that supports hard links. Read only `audit/*.json` as completed records. An interrupted process may leave a hidden `.pending-*` file. The CLI exits with an error if logging fails.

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
Add a REST API adapter.
Add a lightweight React dashboard.
Add OAuth-style user permissions.
Add role-based workflow policies.
Add webhook simulation.
Add candidate communication templates.
Add integration tests for multi-step workflows.
Author

Matias Mercado
