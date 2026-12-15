"use server";

import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { ATTEMPT_KINDS, isSyncedStore, type AttemptReport, type ProblemStat, type Progress, type ViewReport } from "./keys";

// Server half of progress sync. Every action resolves the user from the session cookie and does
// nothing for guests. Writes are "newest wins" so replays and several devices are safe.

const MAX_ROWS = 2000;
const int = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);
const validId = (id: string) => id.length > 0 && id.length <= 120;

export async function pullAll(): Promise<{ progress: Record<string, Progress>; problems: Record<string, ProblemStat> } | null> {
  const uid = await currentUserId();
  if (!uid) return null;
  const db = sql();
  const [rows, probs] = await Promise.all([
    db`select store, item_id, attempts, correct, last, ts from question_progress where user_id = ${uid}`,
    db`select slug, best, total, ts from problem_stats where user_id = ${uid}`,
  ]);
  const progress: Record<string, Progress> = {};
  for (const r of rows) {
    (progress[r.store] ??= {})[r.item_id] = { attempts: r.attempts, correct: r.correct, last: r.last, ts: Number(r.ts) };
  }
  const problems: Record<string, ProblemStat> = {};
  for (const p of probs) problems[p.slug] = { best: p.best, total: p.total, ts: Number(p.ts) };
  return { progress, problems };
}

export async function pushProgress(store: string, entries: Progress): Promise<void> {
  const uid = await currentUserId();
  if (!uid || !isSyncedStore(store)) return;
  const rows = Object.entries(entries)
    .filter(([id]) => validId(id))
    .slice(0, MAX_ROWS)
    .map(([id, s]) => ({ id, attempts: int(s.attempts), correct: int(s.correct), last: s.last === true, ts: int(s.ts) }));
  if (!rows.length) return;
  await sql()`
    insert into question_progress (user_id, store, item_id, attempts, correct, last, ts)
    select ${uid}, ${store}, r.id, r.attempts, r.correct, r.last, r.ts
    from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as r(id text, attempts int, correct int, last boolean, ts bigint)
    on conflict (user_id, store, item_id) do update
      set attempts = excluded.attempts, correct = excluded.correct, last = excluded.last, ts = excluded.ts
      where excluded.ts > question_progress.ts`;
}

export async function resetStore(store: string): Promise<void> {
  const uid = await currentUserId();
  if (!uid || !isSyncedStore(store)) return;
  await sql()`delete from question_progress where user_id = ${uid} and store = ${store}`;
}

export async function pushProblems(entries: Record<string, ProblemStat>): Promise<void> {
  const uid = await currentUserId();
  if (!uid) return;
  const rows = Object.entries(entries)
    .filter(([slug]) => validId(slug))
    .slice(0, MAX_ROWS)
    .map(([slug, s]) => ({ slug, best: int(s.best), total: int(s.total), ts: int(s.ts) }));
  if (!rows.length) return;
  await sql()`
    insert into problem_stats (user_id, slug, best, total, ts)
    select ${uid}, r.slug, r.best, r.total, r.ts
    from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as r(slug text, best int, total int, ts bigint)
    on conflict (user_id, slug) do update
      set best = excluded.best, total = excluded.total, ts = excluded.ts
      where excluded.best >= problem_stats.best`;
}

export async function resetProblems(): Promise<void> {
  const uid = await currentUserId();
  if (!uid) return;
  await sql()`delete from problem_stats where user_id = ${uid}`;
}

/** Where the signed-in user is right now (one row per user, read by external tools such as an MCP). */
export async function reportView(v: ViewReport): Promise<void> {
  const uid = await currentUserId();
  if (!uid) return;
  if (typeof v?.path !== "string" || !v.path.startsWith("/") || v.path.length > 500) return;
  const course = typeof v.course === "string" && /^[a-z]{2}\d{4}$/.test(v.course) ? v.course : null;
  const title = typeof v.pageTitle === "string" ? v.pageTitle.slice(0, 200) : null;
  let context = "{}";
  try {
    const json = JSON.stringify(v.context ?? {});
    if (json.startsWith("{") && json.length <= 4096) context = json;
  } catch {
    /* keep {} */
  }
  await sql()`
    insert into current_view (user_id, path, course, page_title, context, visible, updated_at)
    values (${uid}, ${v.path}, ${course}, ${title}, ${context}::jsonb, ${v.visible === true}, now())
    on conflict (user_id) do update
      set path = excluded.path, course = excluded.course, page_title = excluded.page_title,
          context = excluded.context, visible = excluded.visible, updated_at = now()`;
}

const MAX_ATTEMPT_STATE = 64 * 1024;
const ATTEMPT_ID = /^[\w:.-]{1,120}$/;
const toIso = (ms: unknown) => (typeof ms === "number" && Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null);

/** Mirror one test attempt (answers included) to test_attempts, read by the study MCP. */
export async function pushAttempt(a: AttemptReport): Promise<void> {
  const uid = await currentUserId();
  if (!uid) return;
  if (typeof a?.id !== "string" || !ATTEMPT_ID.test(a.id)) return;
  if (typeof a.course !== "string" || !/^[a-z]{2}\d{4}$/.test(a.course)) return;
  if (!(ATTEMPT_KINDS as readonly string[]).includes(a.kind)) return;
  const status = a.status === "finished" || a.status === "abandoned" ? a.status : "in_progress";
  const itemIds = Array.isArray(a.itemIds) ? a.itemIds.filter((x) => typeof x === "string" && validId(x)).slice(0, 200) : [];
  let state = "{}";
  try {
    const json = JSON.stringify(a.state ?? {});
    state = json.startsWith("{") && json.length <= MAX_ATTEMPT_STATE ? json : JSON.stringify({ truncated: true });
  } catch {
    /* keep {} */
  }
  const title = typeof a.title === "string" ? a.title.slice(0, 200) : null;
  const started = toIso(a.startedAt) ?? new Date().toISOString();
  const finished = status === "finished" ? (toIso(a.finishedAt) ?? new Date().toISOString()) : null;
  // The id is client-made: never let one user's push touch another user's row.
  await sql()`
    insert into test_attempts (id, user_id, course, kind, title, item_ids, state, status, started_at, finished_at, updated_at)
    values (${a.id}, ${uid}, ${a.course}, ${a.kind}, ${title}, ${itemIds}, ${state}::jsonb, ${status}, ${started}, ${finished}, now())
    on conflict (id) do update
      set title = excluded.title, item_ids = excluded.item_ids, state = excluded.state, status = excluded.status,
          finished_at = excluded.finished_at, updated_at = now()
      where test_attempts.user_id = excluded.user_id`;
}
