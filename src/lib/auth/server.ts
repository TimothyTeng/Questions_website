import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

// Neon Auth (managed Better Auth). Users live in the neon_auth schema of the Neon database.
//
// Created on first use, not at import: createNeonAuth throws when NEON_AUTH_COOKIE_SECRET is missing,
// and `next build` imports route modules while collecting page data, so an eager instance would fail
// the whole build (e.g. on Vercel before the env vars are set) instead of just the auth requests.
let instance: ReturnType<typeof createNeonAuth> | null = null;

export function getAuth() {
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  });
  return instance;
}

/** The signed-in user's id, or null. Never trust a user id sent from the browser. */
export async function currentUserId(): Promise<string | null> {
  try {
    const { data } = await getAuth().getSession();
    return data?.user?.id ?? null;
  } catch {
    return null;
  }
}
