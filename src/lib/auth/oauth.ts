"use client";

import { authClient } from "@/lib/auth/client";

// Neon Auth sends MCP clients' users to the sign-in page with the signed authorization request in
// the query. A normal visit has no OAuth query (and oauth2.continue would answer 400 for it).
export function hasOAuthQuery() {
  if (typeof window === "undefined") return false;
  const p = new URLSearchParams(window.location.search);
  return p.has("client_id") && p.has("response_type");
}

/** Resume the authorization request (the client navigates on success). Returns an error, or null. */
export async function continueOAuth(): Promise<string | null> {
  const { error } = await authClient.oauth2.continue({ selected: true });
  return error ? "This sign-in link expired. Go back to the app you were connecting and try again." : null;
}
