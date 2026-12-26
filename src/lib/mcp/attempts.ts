// Reads for the study MCP: where the user is (current_view) and their test attempts.
// Every query is scoped to the token's user id.

import { sql } from "@/lib/db";
import { getItem, isCourse, publicView, type Course } from "./content";
import { vet, type Verdict } from "./vet";

/** current_view is refreshed every 60 s while the tab is visible. */
const STALE_MS = 2.5 * 60_000;

export interface CurrentView {
  path: string;
  course: Course | null;
  pageTitle: string | null;
  context: Record<string, unknown>;
  visible: boolean;
  updatedAt: string;
  stale: boolean;
}

export async function currentView(uid: string): Promise<CurrentView | null> {
  const rows = await sql()`select path, course, page_title, context, visible, updated_at from current_view where user_id = ${uid}`;
  const r = rows[0];
  if (!r) return null;
  const updated = new Date(r.updated_at);
  return {
    path: r.path,
    course: isCourse(r.course) ? r.course : null,
    pageTitle: r.page_title,
    context: (r.context ?? {}) as Record<string, unknown>,
    visible: r.visible,
    updatedAt: updated.toISOString(),
    stale: Date.now() - updated.getTime() > STALE_MS || !r.visible,
  };
}

/** Item ids on screen, from whichever context fields the page reports. */
export function onScreenIds(v: CurrentView): string[] {
  const c = v.context;
  const ids = new Set<string>();
  const add = (x: unknown) => typeof x === "string" && x && ids.add(x);
  if (Array.isArray(c.questionIds)) c.questionIds.forEach(add);
  add(c.questionId);
  add(c.cardId);
  if (typeof c.itemId === "string") add(c.kind === "p" ? `code:${c.itemId}` : c.itemId);
  if (typeof c.slug === "string") add(`code:${c.slug}`);
  const m = /^\/(sc1001|sc1005|sc1002\/test)\/code\/([\w-]+)/.exec(v.path);
  if (m) add(`code:${m[2]}`);
  return [...ids];
}

export interface AttemptRow {
  id: string;
  course: Course;
  kind: string;
  title: string | null;
  itemIds: string[];
  state: { answers?: Record<string, unknown>; marks?: Record<string, unknown>; code?: Record<string, string>; coding?: Record<string, { passed: number; total: number }>; lastRun?: string | null } & Record<string, unknown>;
  status: string;
  startedAt: string;
  finishedAt: string | null;
  updatedAt: string;
}

const toRow = (r: Record<string, unknown>): AttemptRow => ({
  id: r.id as string,
  course: r.course as Course,
  kind: r.kind as string,
  title: (r.title as string) ?? null,
  itemIds: (r.item_ids as string[]) ?? [],
  state: (r.state ?? {}) as AttemptRow["state"],
  status: r.status as string,
  startedAt: new Date(r.started_at as string).toISOString(),
  finishedAt: r.finished_at ? new Date(r.finished_at as string).toISOString() : null,
  updatedAt: new Date(r.updated_at as string).toISOString(),
});

export async function listAttempts(uid: string, o: { course?: Course | null; status?: string | null; kind?: string | null; limit?: number }) {
  const rows = await sql()`
    select id, course, kind, title, item_ids, state, status, started_at, finished_at, updated_at
    from test_attempts
    where user_id = ${uid}
      and (${o.course ?? null}::text is null or course = ${o.course ?? null})
      and (${o.status ?? null}::text is null or status = ${o.status ?? null})
      and (${o.kind ?? null}::text is null or kind = ${o.kind ?? null})
    order by updated_at desc
    limit ${Math.min(Math.max(o.limit ?? 10, 1), 50)}`;
  return rows.map(toRow);
}

export async function attemptById(uid: string, id: string) {
  const rows = await sql()`
    select id, course, kind, title, item_ids, state, status, started_at, finished_at, updated_at
    from test_attempts where user_id = ${uid} and id = ${id}`;
  return rows[0] ? toRow(rows[0]) : null;
}

/**
 * Resolve "current" (the attempt on the open tab, else the newest in-progress one), "latest"
 * (newest test that isn't abandoned, code drafts excluded), or an explicit id.
 */
export async function resolveAttempt(uid: string, which: string, course?: Course | null): Promise<AttemptRow | null> {
  if (which !== "current" && which !== "latest") return attemptById(uid, which);
  if (which === "current") {
    const v = await currentView(uid);
    const id = typeof v?.context.attemptId === "string" ? v.context.attemptId : null;
    if (id) {
      const a = await attemptById(uid, id);
      if (a) return a;
    }
    const [a] = await listAttempts(uid, { course: course ?? v?.course ?? null, status: "in_progress", limit: 1 });
    return a ?? null;
  }
  const rows = await sql()`
    select id, course, kind, title, item_ids, state, status, started_at, finished_at, updated_at
    from test_attempts
    where user_id = ${uid} and status <> 'abandoned' and kind <> 'code'
      and (${course ?? null}::text is null or course = ${course ?? null})
    order by updated_at desc limit 1`;
  return rows[0] ? toRow(rows[0]) : null;
}

/** The student's stored answer for one item in an attempt (code items read state.code). */
export function answerIn(a: AttemptRow, itemId: string): unknown {
  if (itemId.startsWith("code:")) return a.state.code?.[itemId.slice(5)];
  return a.state.answers?.[itemId];
}

/** The newest attempt that contains this item and has an answer for it. */
export async function latestAnswerFor(uid: string, course: Course, itemId: string): Promise<{ attempt: AttemptRow; answer: unknown } | null> {
  const rows = await sql()`
    select id, course, kind, title, item_ids, state, status, started_at, finished_at, updated_at
    from test_attempts
    where user_id = ${uid} and course = ${course} and ${itemId} = any(item_ids)
    order by updated_at desc limit 5`;
  for (const r of rows) {
    const a = toRow(r);
    const ans = answerIn(a, itemId);
    if (ans !== undefined && ans !== null && ans !== "") return { attempt: a, answer: ans };
  }
  return null;
}

export interface VettedItem {
  n: number;
  id: string;
  question?: ReturnType<typeof publicView>;
  verdict: Verdict;
  expected?: string;
  solution?: string;
  rubric?: { point: string; marks: number }[];
  flagged?: boolean;
  checked?: boolean;
}

/** Vet every item of an attempt. */
export function vetAttempt(a: AttemptRow, o: { includeSolutions: boolean }) {
  const flags = new Set(Array.isArray(a.state.flags) ? (a.state.flags as string[]) : []);
  const checked = Array.isArray(a.state.checked) ? new Set(a.state.checked as string[]) : null;
  const items: VettedItem[] = a.itemIds.map((id, i) => {
    const it = getItem(a.course, id);
    if (!it) return { n: i + 1, id, verdict: { status: "not_gradable", given: String(answerIn(a, id) ?? ""), detail: "Question not found in the current bank." } };
    const slug = id.startsWith("code:") ? id.slice(5) : null;
    const verdict = vet(it, answerIn(a, id), a.state.marks?.[id], slug ? { coding: a.state.coding?.[slug], lastRun: a.state.lastRun ?? null } : undefined);
    return {
      n: i + 1,
      id,
      question: publicView(it),
      verdict,
      ...(o.includeSolutions ? { expected: it.answer, solution: it.solution, rubric: it.rubric } : {}),
      ...(flags.has(id) ? { flagged: true } : {}),
      ...(checked ? { checked: checked.has(id) } : {}),
    };
  });
  const tally: Record<string, number> = {};
  let got = 0;
  let max = 0;
  for (const it of items) {
    tally[it.verdict.status] = (tally[it.verdict.status] ?? 0) + 1;
    if (it.verdict.score) {
      got += it.verdict.score.got;
      max += it.verdict.score.max;
    }
  }
  return { items, summary: { counts: tally, autoMarked: { got: Math.round(got * 100) / 100, max } } };
}
