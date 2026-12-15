import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { withMcpAuth } from "@neon/oauth/mcp/next";
import { connection } from "next/server";
import { mcpAuth, notConfigured } from "@/lib/mcp/auth";
import { createStudyServer } from "@/lib/mcp/server";

// Study MCP endpoint (Streamable HTTP, stateless): one server + transport per request, bound to the
// user in the verified access token. Connect claude.ai to https://<site>/mcp.

// Cold starts may download the embedding model for search_notes.
export const maxDuration = 60;

type Handler = (request: Request, ctx: unknown) => Promise<Response>;
let guarded: Handler | null = null;

function handler(): Handler | null {
  if (guarded) return guarded;
  const auth = mcpAuth();
  if (!auth) return null;
  guarded = withMcpAuth(auth, async (request, result) => {
    const server = createStudyServer(result.sub);
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    try {
      return await transport.handleRequest(request, { authInfo: auth.toAuthInfo(result) });
    } finally {
      // Stateless: nothing outlives the request.
      void server.close();
    }
  });
  return guarded;
}

async function handle(request: Request) {
  await connection();
  const h = handler();
  return h ? h(request, undefined) : notConfigured();
}

export const POST = handle;
export const GET = handle;
export const DELETE = handle;
