import "server-only";
import { createMcpAuth, type McpAuth } from "@neon/oauth/mcp";

// Access tokens come from Neon Auth's OAuth 2.1 server (the same accounts as the site). The token's
// `aud` must be MCP_RESOURCE (this server's /mcp URL) and its `iss` the branch's NEON_AUTH_BASE_URL.

let auth: McpAuth | null = null;

/** null when the env isn't configured (the routes then answer 503). */
export function mcpAuth(): McpAuth | null {
  if (auth) return auth;
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const resource = process.env.MCP_RESOURCE;
  if (!baseUrl || !resource) return null;
  auth = createMcpAuth({ baseUrl, resource });
  return auth;
}

export const notConfigured = () =>
  new Response("MCP server not configured: set NEON_AUTH_BASE_URL and MCP_RESOURCE.", { status: 503, headers: { "Content-Type": "text/plain" } });
