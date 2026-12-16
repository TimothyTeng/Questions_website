import { getAuth } from "@/lib/auth/server";

// Proxies the browser's auth requests (sign in/up/out, session) to Neon Auth.
// The handler is resolved per request so the build doesn't need the auth env vars.
type Handlers = ReturnType<ReturnType<typeof getAuth>["handler"]>;
type Ctx = Parameters<Handlers["GET"]>[1];

const forward =
  (method: keyof Handlers) =>
  (request: Request, ctx: Ctx): Promise<Response> =>
    getAuth().handler()[method](request, ctx);

export const GET = forward("GET");
export const POST = forward("POST");
export const PUT = forward("PUT");
export const PATCH = forward("PATCH");
export const DELETE = forward("DELETE");
