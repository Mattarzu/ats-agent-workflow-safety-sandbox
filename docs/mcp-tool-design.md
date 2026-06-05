# MCP-like tool design

This project models ATS operations as AI-agent-callable tools.

The current implementation does not connect to any real external ATS API and does not expose a production MCP server. Instead, it uses a local, deterministic tool layer to demonstrate how recruiting operations can be structured safely.

## Tool-like actions

The demo includes these MCP-inspired operations:

- scoreCandidate(candidate, job)
- draftCandidateEmail(candidate, job)
- generatePipelineReport(applications)
- buildMoveHighScoreCandidatesPlan(input)
- validateWorkflowPlan(plan)
- executeWorkflow(input)

## Design goal

The main goal is to separate reasoning/planning from execution.

An AI agent should be able to propose recruiting workflow actions, but it should not directly mutate ATS data without validation, auditability and explicit approval.

## Future MCP extension

A future version could expose the workflow tools as MCP-compatible tools such as:

- list_candidates
- get_candidate
- score_candidate
- move_application
- draft_candidate_email
- generate_pipeline_report
- run_workflow_dry_run
- execute_approved_workflow

The same separation between dry-run and execution should remain mandatory.
