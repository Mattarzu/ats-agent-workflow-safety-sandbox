import { createToolHandler, tools } from "./workflowTools.js";

type Params = Record<string, unknown>;

function isObject(value: unknown): value is Params {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isParams(value: unknown): value is Params {
  return isObject(value) && (!("_meta" in value) || isObject(value._meta));
}

function error(code: number, message: string) {
  return { error: { code, message } };
}

const invalidParams = error(-32602, "Invalid parameters.");

export function createSession(approvedReviewId?: string) {
  const callTool = createToolHandler(approvedReviewId);
  let state: "new" | "initializing" | "ready" = "new";

  function dispatch(method: string, params: Params) {
    if (method === "ping") return { result: {} };
    if (method === "initialize") {
      if (state !== "new") return error(-32600, "Session already initialized.");
      if (typeof params.protocolVersion !== "string" || !params.protocolVersion ||
          !isObject(params.capabilities) || !isObject(params.clientInfo) ||
          typeof params.clientInfo.name !== "string" || typeof params.clientInfo.version !== "string") {
        return invalidParams;
      }
      state = "initializing";
      return {
        result: {
          protocolVersion: "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "ats-agent-workflow-safety-sandbox", version: "1.0.0" }
        }
      };
    }
    if (state !== "ready") return error(-32002, "Session not initialized.");
    if (method === "tools/list") return { result: { tools } };
    if (method !== "tools/call") return error(-32601, "Method not found.");

    const { name, arguments: args = {} } = params;
    if (typeof name !== "string" || !isObject(args) ||
        Object.keys(params).some((key) => !["name", "arguments", "_meta"].includes(key))) {
      return invalidParams;
    }
    return callTool(name, args);
  }

  return function handle(message: unknown) {
    const envelope = { jsonrpc: "2.0", id: null };
    if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string" ||
        "result" in message || "error" in message) {
      return { ...envelope, ...error(-32600, "Invalid request.") };
    }

    const { id, method, params = {} } = message;
    // Notifications never dispatch tools, including a tools/call missing its id.
    if (id === undefined) {
      if (method === "notifications/initialized" && state === "initializing" && isParams(params)) {
        state = "ready";
      }
      return;
    }
    if (typeof id !== "string" && !Number.isSafeInteger(id)) {
      return { ...envelope, ...error(-32600, "Invalid request ID.") };
    }
    try {
      const response = isParams(params) ? dispatch(method, params) : invalidParams;
      return { ...envelope, id, ...response };
    } catch {
      return { ...envelope, id, ...error(-32603, "Internal error.") };
    }
  };
}
