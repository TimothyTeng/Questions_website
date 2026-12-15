"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { signOutLocal } from "@/lib/sync/client";

/** Sign-in link, or the signed-in user's name with a sign-out button. Sits at the end of the top bar. */
export function AccountMenu() {
  const { data, isPending } = authClient.useSession();
  const path = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (isPending) return <span className="account" aria-hidden />;

  if (!data?.user) {
    if (path.startsWith("/auth/")) return <span className="account" />;
    return (
      <span className="account">
        <Link href={`/auth/sign-in?next=${encodeURIComponent(path)}`} className="btn small-btn">
          Sign in
        </Link>
      </span>
    );
  }

  const signOut = async () => {
    setBusy(true);
    try {
      await authClient.signOut();
      signOutLocal();
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="account">
      <span className="account-name muted small" title={data.user.email}>
        {data.user.name || data.user.email}
      </span>
      <button className="btn small-btn" onClick={signOut} disabled={busy}>
        Sign out
      </button>
    </span>
  );
}
