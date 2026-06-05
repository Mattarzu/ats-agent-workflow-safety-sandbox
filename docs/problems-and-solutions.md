
Problems and solutions
Problem 1: Avoiding unsafe automatic execution

AI agents can be useful in recruiting workflows, but letting them mutate ATS data directly is risky.

Solution

The demo separates dry-run planning from approved execution.

npm run demo generates a workflow plan only.
npm run demo:execute simulates explicitly approved execution.
Problem 2: Making the demo relevant without real API credentials

The project should be self-contained and runnable by anyone reviewing the repository.

Solution

The demo uses mock ATS data and an adapter-friendly architecture. The same tool layer could later be connected to a real ATS API.

Problem 3: Making AI-agent actions auditable

Recruiting actions need traceability.

Solution

The approved execution path writes an audit log containing the workflow metadata and planned actions.

Problem 4: Keeping the scope realistic

Building a full ATS clone would be too broad for this assignment.

Solution

The project focuses on one high-signal workflow:

Move high-score candidates to Interview and draft personalized interview emails.
