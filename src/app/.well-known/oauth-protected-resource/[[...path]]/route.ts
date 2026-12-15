import { createMetadataHandlers } from "@neon/oauth/mcp/next";
import { connection } from "next/server";
import { mcpAuth, notConfigured } from "@/lib/mcp/auth";

// RFC 9728 protected-resource metadata for /mcp: tells MCP clients (claude.ai) to sign in with
// Neon Auth. Served at /.well-known/oauth-protected-resource and …/mcp.

export async function GET(request: Request) {
  await connection();
  const auth = mcpAuth();
  return auth ? createMetadataHandlers(auth).GET(request) : notConfigured();
}

export async function OPTIONS(request: Request) {
  await connection();
  const auth = mcpAuth();
  return auth ? createMetadataHandlers(auth).OPTIONS(request) : notConfigured();
}
