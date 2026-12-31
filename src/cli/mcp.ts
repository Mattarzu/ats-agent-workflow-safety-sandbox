import { once } from "node:events";
import { createSession } from "../mcp/session.js";
import { reviewPattern } from "../mcp/workflowTools.js";

const [flag, reviewId, ...extra] = process.argv.slice(2);
if (flag !== undefined && (flag !== "--approve-review" || !reviewId ||
    !reviewPattern.test(reviewId) || extra.length)) {
  console.error("Usage: npm run --silent mcp -- [--approve-review <review ID>]");
  process.exit(1);
}

const handle = createSession(reviewId);
const decoder = new TextDecoder("utf-8", { fatal: true });
const parseError = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error." } };

// Bound memory even if a peer never sends a newline. Discard oversized
// requests through their delimiter so a suffix cannot become a new request.
const frame = Buffer.alloc(64 * 1024);
let length = 0;
for await (const chunk of process.stdin) {
  let start = 0;
  while (start < chunk.length) {
    const newline = chunk.indexOf(10, start);
    const end = newline === -1 ? chunk.length : newline;
    if (length + end - start <= frame.length) chunk.copy(frame, length, start, end);
    length += end - start;
    if (newline === -1) break;
    start = newline + 1;

    let message: unknown;
    try {
      if (length <= frame.length) message = JSON.parse(decoder.decode(frame.subarray(0, length)));
    } catch {
      // Invalid UTF-8 and JSON are both parse errors.
    }
    length = 0;
    const response = message === undefined ? parseError : handle(message);
    if (response && !process.stdout.write(JSON.stringify(response) + "\n")) {
      await once(process.stdout, "drain");
    }
  }
}
