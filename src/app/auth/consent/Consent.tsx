"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";

// OAuth consent for MCP clients (e.g. Claude connecting to /mcp). Neon Auth sends the browser here
// with the signed authorization request in the query; approving returns a code to the client.

interface PublicClient {
  client_id: string;
  client_name?: string;
  client_uri?: string;
  redirect_uris?: string[];
}
interface Request {
  client: PublicClient;
  scope: string;
  resource: string;
}

const host = (uri: string) => {
  try {
    return new URL(uri).host;
  } catch {
    return uri;
  }
};
const loopback = (uri: string) => {
  try {
    return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(uri).hostname);
  } catch {
    return false;
  }
};

export function Consent() {
  const [req, setReq] = useState<Request | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // window is only read in an effect (this page is prerendered).
      const search = window.location.search;
      const params = new URLSearchParams(search);
      const { data: session } = await authClient.getSession();
      if (cancelled) return;
      if (!session?.user) {
        window.location.replace(`/auth/sign-in${search}`);
        return;
      }
      const clientId = params.get("client_id");
      if (!clientId) {
        setError("This page is opened by an app asking for access. Nothing to approve here.");
        return;
      }
      const { data, error } = await authClient.oauth2.publicClient({ query: { client_id: clientId } });
      if (cancelled) return;
      if (error) {
        setError(error.message || "Could not load the app's details.");
        return;
      }
      setReq({ client: data as PublicClient, scope: params.get("scope") ?? "", resource: params.get("resource") ?? "" });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function respond(accept: boolean) {
    setPending(true);
    setError(null);
    const { error } = await authClient.oauth2.consent({ accept });
    setPending(false);
    if (error) setError(error.message || "Something went wrong. Go back to the app and try again.");
  }

  const redirects = req?.client.redirect_uris ?? [];
  const onlyLoopback = redirects.length > 0 && redirects.every(loopback);

  return (
    <main className="page narrow">
      <div className="card auth-card">
        <h1>Allow access</h1>
        {req ? (
          <>
            <p className="lead">
              <strong>{req.client.client_name || req.client.client_id}</strong> wants to read your study data: the page you have open, your test attempts and
              answers, and your progress. It can&apos;t change anything.
            </p>
            {req.client.client_uri && <p className="small">App site: {host(req.client.client_uri)}</p>}
            {redirects.length > 0 && <p className="small">Sends you back to: {redirects.map(host).join(", ")}</p>}
            {req.scope && <p className="small muted">Scopes: {req.scope}</p>}
            {req.resource && <p className="small muted">For: {req.resource}</p>}
            {onlyLoopback && (
              <p className="auth-error" role="alert">
                This app only redirects to your own computer (localhost). Its name is self-reported, so only allow it if you started this connection yourself.
              </p>
            )}
          </>
        ) : (
          !error && <p className="muted">Loading…</p>
        )}
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button className="btn primary" disabled={!req || pending} onClick={() => void respond(true)}>
            Allow
          </button>
          <button className="btn" disabled={!req || pending} onClick={() => void respond(false)}>
            Deny
          </button>
        </div>
      </div>
    </main>
  );
}
