"use client";

import { useEffect, useId, useSyncExternalStore } from "react";

// What is on screen right now, beyond the URL (topic, mode, visible question ids…).
// Pages call useViewContext; the ViewTracker merges it into the current_view report.

const parts = new Map<string, Record<string, unknown>>();
const listeners = new Set<() => void>();
let merged: Record<string, unknown> = {};

function publish() {
  merged = Object.assign({}, ...parts.values());
  listeners.forEach((l) => l());
}

/** Describe what this component is showing. Pass plain JSON (ids, names, numbers), never answers. */
export function useViewContext(ctx: Record<string, unknown> | null | undefined) {
  const id = useId();
  const json = JSON.stringify(ctx ?? {});
  useEffect(() => {
    parts.set(id, JSON.parse(json));
    publish();
    return () => {
      parts.delete(id);
      publish();
    };
  }, [id, json]);
}

export function useMergedViewContext(): Record<string, unknown> {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => merged,
    () => merged,
  );
}
