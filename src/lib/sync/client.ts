"use client";

import { pullAll, pushAttempt, pushProblems, pushProgress, resetProblems, resetStore } from "./actions";
import { PROBLEMS_KEY, SYNCED_STORES, type AttemptReport, type ProblemStat, type Progress } from "./keys";

// Browser half of progress sync. localStorage stays the working copy (so guests and offline use
// keep working); while signed in, every change is also sent to Neon, and on sign-in / page load the
// account's copy is merged back into localStorage.

const USER_KEY = "sync-user";
const AT_KEY = "sync-at";

/** Stores loaded on this page re-read localStorage when told to (after a merge or clear). */
const invalidators = new Map<string, () => void>();
export function registerStore(key: string, invalidate: () => void) {
  invalidators.set(key, invalidate);
}

/** The user whose progress is currently mirrored to the server (null = guest / not merged yet). */
let active: string | null = null;
let syncing: Promise<void> | null = null;

const warn = (e: unknown) => console.warn("[sync]", e);

function readJson<T>(key: string): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "{}") ?? {}) as T;
  } catch {
    return {} as T;
  }
}
function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
  invalidators.get(key)?.();
}
function lsGet(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function lsSet(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

// ---------------------------------------------------------------- live pushes from the stores

export function pushEntries(store: string, entries: Progress) {
  if (active) pushProgress(store, entries).catch(warn);
}
export function pushReset(store: string) {
  if (active) resetStore(store).catch(warn);
}
export function pushProblem(entries: Record<string, ProblemStat>) {
  if (active) pushProblems(entries).catch(warn);
}
export function pushProblemsReset() {
  if (active) resetProblems().catch(warn);
}

/** Attempts reported before the account finished merging; sent once it has (latest per id). */
const pendingAttempts = new Map<string, AttemptReport>();
export function pushAttemptReport(report: AttemptReport) {
  if (active) pushAttempt(report).catch(warn);
  else pendingAttempts.set(report.id, report);
}
function flushAttempts() {
  for (const r of pendingAttempts.values()) pushAttempt(r).catch(warn);
  pendingAttempts.clear();
}

// ---------------------------------------------------------------- merge on sign-in / load

/**
 * Merge the account's progress with this browser's.
 * - Guest progress (no previous user here) is all kept: newer attempt wins per question.
 * - Same user as last time: the server copy wins, except changes made here since the last sync.
 * - A different user: this browser's leftovers are dropped first.
 */
export function syncFor(userId: string): Promise<void> {
  if (active === userId) return Promise.resolve();
  if (syncing) return syncing;
  syncing = (async () => {
    const prevUser = lsGet(USER_KEY);
    if (prevUser && prevUser !== userId) clearLocal();
    const since = prevUser === userId ? Number(lsGet(AT_KEY) ?? 0) : -1; // -1: keep every local entry

    const server = await pullAll();
    if (!server) return; // session vanished

    // Synchronous from here on, so nothing recorded meanwhile can be lost.
    const now = Date.now();
    for (const key of SYNCED_STORES) {
      const remote = server.progress[key] ?? {};
      const local = readJson<Progress>(key);
      const merged: Progress = { ...remote };
      const toPush: Progress = {};
      for (const [id, s] of Object.entries(local)) {
        if (s.ts > since && (!remote[id] || s.ts > remote[id].ts)) {
          merged[id] = s;
          toPush[id] = s;
        }
      }
      writeJson(key, merged);
      if (Object.keys(toPush).length) pushProgress(key, toPush).catch(warn);
    }

    const localP = readJson<Record<string, ProblemStat>>(PROBLEMS_KEY);
    const mergedP = { ...server.problems };
    const pushP: Record<string, ProblemStat> = {};
    for (const [slug, s] of Object.entries(localP)) {
      const r = server.problems[slug];
      if (s.ts > since && (!r || s.best > r.best)) {
        mergedP[slug] = s;
        pushP[slug] = s;
      }
    }
    writeJson(PROBLEMS_KEY, mergedP);
    if (Object.keys(pushP).length) pushProblems(pushP).catch(warn);

    lsSet(USER_KEY, userId);
    lsSet(AT_KEY, String(now));
    active = userId;
    flushAttempts();
  })()
    .catch(warn)
    .finally(() => {
      syncing = null;
    });
  return syncing;
}

/** Session ended without an explicit sign-out (e.g. expired): stop mirroring, keep local data. */
export function pauseSync() {
  active = null;
}

/** Explicit sign-out: the account's progress leaves this browser so the next person starts clean. */
export function signOutLocal() {
  active = null;
  pendingAttempts.clear();
  clearLocal();
  lsSet(USER_KEY, null);
  lsSet(AT_KEY, null);
}

function clearLocal() {
  for (const key of [...SYNCED_STORES, PROBLEMS_KEY]) {
    lsSet(key, null);
    invalidators.get(key)?.();
  }
}
