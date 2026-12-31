# MCP tools and approval

The local server uses mock ATS data. It never sends email or updates an application. A successful simulation writes a JSON audit record.

## Connect a client

Use a trusted project directory as the working directory, with `node` as the command and `["--import", "tsx", "src/cli/mcp.ts"]` as the arguments. The equivalent npm command is `npm run --silent mcp`. Keep stdout reserved for protocol messages.

The server supports MCP 2025-06-18 over stdio. Send one UTF-8 JSON-RPC object per line (up to 64 KiB), starting with `initialize` and `notifications/initialized`. It supports `ping`, `tools/list` and `tools/call`.

| Tool | Arguments | Result |
| --- | --- | --- |
| `run_workflow_dry_run` | Optional `minimumScore` from 0 to 100, default 80 | Plan, validation and `reviewId` |
| `execute_approved_workflow` | Only `reviewId` | Review ID, move and draft counts, relative audit path |

## Review and execute

1. Preview the plan and inspect the proposed actions. For the default threshold, `npm run demo` also prints the review ID.
2. To approve, the operator starts a fresh server with `--approve-review <id>` appended to the Node arguments. Keep launch arguments under human control. The ID identifies the plan and is public.
3. Preview again with the same threshold. Call `execute_approved_workflow` with the returned ID. It must match both the latest valid, nonempty preview and the operator's approval.

The server consumes approval before rebuilding and checking the plan, even if logging fails. It rejects a symlinked `audit/` directory. Check the audit history before retrying. Approval lasts for one attempt **per process**. Remove the launch flag after use because automatic restarts with the same flag renew approval.

## Tool-like actions

The demo includes these MCP-inspired operations:

- scoreCandidate(candidate, job)
- draftCandidateEmail(candidate, job)
- generatePipelineReport(applications)
- buildMoveHighScoreCandidatesPlan(input)
- validateWorkflowPlan(plan)
- executeWorkflow(input)
