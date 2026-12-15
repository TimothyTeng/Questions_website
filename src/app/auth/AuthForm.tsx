"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { continueOAuth, hasOAuthQuery } from "@/lib/auth/oauth";

/** Only same-site paths are allowed as a post-login destination. */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/auth/") ? n : "/");

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const up = mode === "sign-up";
  // Sent here by an MCP client (e.g. Claude) mid-OAuth: the query is the signed authorization request.
  const oauth = params.has("client_id") && params.has("response_type");

  // Already signed in: resume the authorization request straight away.
  useEffect(() => {
    if (!hasOAuthQuery()) return;
    let cancelled = false;
    (async () => {
      const { data } = await authClient.getSession();
      if (cancelled || !data?.user) return;
      const msg = await continueOAuth();
      if (msg && !cancelled) setError(msg);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    setPending(true);
    setError(null);
    try {
      const { data, error } = up
        ? await authClient.signUp.email({ email, password, name: String(f.get("name") ?? "").trim() || email.split("@")[0] })
        : await authClient.signIn.email({ email, password });
      if (error) {
        setError(error.message || (up ? "Could not create the account." : "Wrong email or password."));
        return;
      }
      if (hasOAuthQuery()) {
        // The SDK follows the server's redirect itself when there is one; otherwise resume the flow.
        if (data && "redirect" in data && data.redirect) return;
        const msg = await continueOAuth();
        if (msg) setError(msg);
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setPending(false);
    }
  }

  const other = oauth
    ? `/auth/${up ? "sign-in" : "sign-up"}?${params.toString()}`
    : `/auth/${up ? "sign-in" : "sign-up"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <main className="page narrow">
      <form className="card auth-card" onSubmit={onSubmit}>
        <h1>{up ? "Create an account" : "Sign in"}</h1>
        <p className="lead">
          {oauth
            ? "Sign in to connect your study account to the app that sent you here. You'll be asked to approve access next."
            : "Your progress and the questions you got wrong are saved to your account, on any device."}
        </p>
        {up && (
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" type="text" autoComplete="name" className="input" />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={up ? "new-password" : "current-password"}
            className="input"
          />
          {up && <p className="muted small">At least 8 characters.</p>}
        </div>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button type="submit" className="btn primary" disabled={pending}>
            {pending ? (up ? "Creating…" : "Signing in…") : up ? "Create account" : "Sign in"}
          </button>
          <span className="spacer" />
          <Link href={other} className="small">
            {up ? "Have an account? Sign in" : "New here? Create an account"}
          </Link>
        </div>
      </form>
    </main>
  );
}
