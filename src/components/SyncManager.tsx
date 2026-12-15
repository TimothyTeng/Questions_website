"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { reportView } from "@/lib/sync/actions";
import { pauseSync, syncFor } from "@/lib/sync/client";
import { useMergedViewContext } from "@/lib/sync/view";

const RESYNC_AFTER = 5 * 60_000;
const HEARTBEAT = 60_000;

/** Keeps the signed-in account's progress merged into this browser. Renders nothing. */
export function SyncManager() {
  const { data, isPending, error } = authClient.useSession();
  const userId = data?.user?.id ?? null;
  const lastSync = useRef(0);

  useEffect(() => {
    if (isPending || error) return;
    if (!userId) {
      pauseSync();
      return;
    }
    syncFor(userId).then(() => (lastSync.current = Date.now()));
    // Pick up progress made on another device when coming back to this tab.
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastSync.current > RESYNC_AFTER) {
        pauseSync();
        syncFor(userId).then(() => (lastSync.current = Date.now()));
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [userId, isPending, error]);

  return null;
}

/**
 * Reports the page the signed-in user is looking at to current_view (one row per user), so tools
 * like an MCP can see where they are. Must sit inside <Suspense> (it reads search params).
 */
export function ViewTracker() {
  const { data } = authClient.useSession();
  const userId = data?.user?.id ?? null;
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const context = useMergedViewContext();
  const ctxJson = JSON.stringify(context);

  useEffect(() => {
    if (!userId) return;
    const path = search ? `${pathname}?${search}` : pathname;
    const course = pathname.split("/")[1] || null;
    const send = () =>
      reportView({
        path,
        course: course && /^[a-z]{2}\d{4}$/.test(course) ? course : null,
        pageTitle: document.title,
        context: JSON.parse(ctxJson),
        visible: document.visibilityState === "visible",
      }).catch((e) => console.warn("[view]", e));

    const debounce = setTimeout(send, 1500);
    const beat = setInterval(() => {
      if (document.visibilityState === "visible") send();
    }, HEARTBEAT);
    document.addEventListener("visibilitychange", send);
    return () => {
      clearTimeout(debounce);
      clearInterval(beat);
      document.removeEventListener("visibilitychange", send);
    };
  }, [userId, pathname, search, ctxJson]);

  return null;
}
