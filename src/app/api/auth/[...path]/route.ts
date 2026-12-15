import { auth } from "@/lib/auth/server";

// Proxies the browser's auth requests (sign in/up/out, session) to Neon Auth.
export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();
