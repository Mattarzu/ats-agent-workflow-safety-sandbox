# Workflow safety

AI agents operating on ATS data can create real operational risk if they can move candidates, reject applications or send emails without guardrails.

This demo uses a simple safety model:

## 1. Dry-run first

The default command is:

```bash
npm run demo
It only generates a plan. It does not modify data.

2. Human confirmation

Workflow plans include:

risk level
destructive flag per action
human confirmation requirement

Execution is blocked unless approval is explicitly passed to the executor.

3. Validation

The validator checks for unsafe conditions, including destructive actions without human confirmation.

4. Audit log

Approved execution writes an audit record to the audit/ directory.

The audit log includes:

timestamp
workflow ID
mode
risk level
confirmation requirement
total actions
full action payloads
5. Clear separation of responsibilities

The project separates:

tools
planner
validator
executor
audit logger

This keeps workflow execution easier to inspect, test and extend.
