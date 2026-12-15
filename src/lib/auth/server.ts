import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

// Neon Auth (managed Better Auth). Users live in the neon_auth schema of the Neon database.
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
});

/** The signed-in user's id, or null. Never trust a user id sent from the browser. */
export async function currentUserId(): Promise<string | null> {
  try {
    const { data } = await auth.getSession();
    return data?.user?.id ?? null;
  } catch {
    return null;
  }
}
