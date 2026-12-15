"use client";

import { useSyncExternalStore } from "react";
import { pushEntries, pushReset, registerStore } from "@/lib/sync/client";
import type { Progress } from "@/lib/sync/keys";

// Per-question attempt history kept in localStorage; mirrored to the signed-in account (see lib/sync).

export type { Progress, QStat } from "@/lib/sync/keys";

const listeners = new Set<() => void>();
const EMPTY: Progress = {};

/** A localStorage-backed attempt history under its own key (one per course). */
export function makeProgressStore(key: string) {
  let snapshot: Progress | null = null;

  function read(): Progress {
    if (snapshot) return snapshot;
    try {
      snapshot = JSON.parse(localStorage.getItem(key) ?? "{}") as Progress;
    } catch {
      snapshot = {};
    }
    return snapshot;
  }

  registerStore(key, () => {
    snapshot = null;
    listeners.forEach((l) => l());
  });

  function write(p: Progress) {
    snapshot = p;
    try {
      localStorage.setItem(key, JSON.stringify(p));
    } catch {
      /* storage unavailable: keep in memory only */
    }
    listeners.forEach((l) => l());
  }

  return {
    recordAnswers(results: { id: string; correct: boolean }[]) {
      const p = { ...read() };
      const now = Date.now();
      const changed: Progress = {};
      for (const r of results) {
        const s = p[r.id] ?? { attempts: 0, correct: 0, last: false, ts: 0 };
        p[r.id] = changed[r.id] = { attempts: s.attempts + 1, correct: s.correct + (r.correct ? 1 : 0), last: r.correct, ts: now };
      }
      write(p);
      pushEntries(key, changed);
    },
    resetProgress() {
      write({});
      pushReset(key);
    },
    useProgress(): Progress {
      return useSyncExternalStore(
        (cb) => {
          listeners.add(cb);
          return () => listeners.delete(cb);
        },
        read,
        () => EMPTY,
      );
    },
  };
}

export const { recordAnswers, resetProgress, useProgress } = makeProgressStore("la-ca2-progress-v1");

/** How many of the given flags are set; re-renders when any flag changes. */
export function useFlagCount(keys: string[]): number {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      try {
        return keys.reduce((n, key) => n + (localStorage.getItem(`la-ca2-flag:${key}`) === "1" ? 1 : 0), 0);
      } catch {
        return 0;
      }
    },
    () => 0,
  );
}

/** Small per-viewer flags (e.g. lesson sections marked as understood). */
export function useFlag(key: string): [boolean, (v: boolean) => void] {
  const k = `la-ca2-flag:${key}`;
  const value = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      try {
        return localStorage.getItem(k) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
  const set = (v: boolean) => {
    try {
      if (v) localStorage.setItem(k, "1");
      else localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
    listeners.forEach((l) => l());
  };
  return [value, set];
}
