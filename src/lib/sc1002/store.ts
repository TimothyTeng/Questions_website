"use client";

import { useSyncExternalStore } from "react";
import { makeProgressStore } from "@/lib/progress";

// SC1002 history, mirrored to the signed-in account: quiz answers, flashcard ratings,
// lesson exercises (by cell id) and coding problems (by slug; correct = every hidden test passed).
export const quiz = makeProgressStore("sc1002-progress-v1");
export const cards = makeProgressStore("sc1002-cards-v1");
export const exercises = makeProgressStore("sc1002-cells-v1");
export const coding = makeProgressStore("sc1002-code-v1");

// Edited lesson cells, kept in this browser only.
const listeners = new Set<() => void>();
const drafts = new Map<string, string | null>();
const draftKey = (cell: string) => `sc1002-cell:${cell}`;

function readCell(id: string): string | null {
  if (!drafts.has(id)) {
    let v: string | null = null;
    try {
      v = localStorage.getItem(draftKey(id));
    } catch {
      /* storage unavailable */
    }
    drafts.set(id, v);
  }
  return drafts.get(id)!;
}

/** Save an edited cell; null goes back to the original code. */
export function saveCell(id: string, code: string | null) {
  drafts.set(id, code);
  try {
    if (code === null) localStorage.removeItem(draftKey(id));
    else localStorage.setItem(draftKey(id), code);
  } catch {
    /* storage unavailable: keep in memory only */
  }
  listeners.forEach((l) => l());
}

export function useCell(id: string): string | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => readCell(id),
    () => null,
  );
}
