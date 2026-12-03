/**
 * Helpers for turning Mastodon API responses into MCP tool results.
 */

export interface ToolResult {
  [key: string]: unknown;
  content: { type: "text"; text: string }[];
  isError?: boolean;
}

export function textResult(text: string): ToolResult {
  return { content: [{ type: "text", text }] };
}

export function jsonResult(value: unknown): ToolResult {
  return textResult(JSON.stringify(value, null, 2));
}

export function errorResult(err: unknown): ToolResult {
  return {
    content: [{ type: "text", text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
    isError: true,
  };
}

/** Run a tool body, returning its value as JSON (or as-is if it is a string) and mapping errors to an error result. */
export async function run(fn: () => Promise<unknown>): Promise<ToolResult> {
  try {
    const value = await fn();
    return typeof value === "string" ? textResult(value) : jsonResult(value);
  } catch (err) {
    return errorResult(err);
  }
}
