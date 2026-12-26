"use client";

import { useEffect, useRef } from "react";
import { pushAttemptReport } from "./client";
import type { AttemptReport } from "./keys";

// Mirrors the attempt a page is running to test_attempts (signed-in users only), so the study MCP
// can vet answers on the latest, a chosen, or the in-progress attempt.

const DEBOUNCE = 3000;

/** A fresh attempt id: `<course>-<kind>-<base36 time><random>`. */
export function newAttemptId(course: string, kind: string): string {
  return `${course}-${kind}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Report `attempt` (null = nothing running). In-progress changes are debounced; finishing or
 * abandoning is sent at once. Anything still pending is flushed when the page hides or unmounts.
 */
export function useAttemptSync(attempt: AttemptReport | null) {
  const json = attempt ? JSON.stringify(attempt) : null;
  const pending = useRef<string | null>(null);

  useEffect(() => {
    if (!json) return;
    pending.current = json;
    const send = () => {
      if (pending.current !== json) return;
      pending.current = null;
      pushAttemptReport(JSON.parse(json) as AttemptReport);
    };
    const report = JSON.parse(json) as AttemptReport;
    const timer = setTimeout(send, report.status === "in_progress" ? DEBOUNCE : 0);
    return () => clearTimeout(timer);
  }, [json]);

  useEffect(() => {
    const flush = () => {
      if (!pending.current) return;
      const j = pending.current;
      pending.current = null;
      pushAttemptReport(JSON.parse(j) as AttemptReport);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);
}

interface ExamAttemptLike {
  answer: string;
  hadImage?: boolean;
  image?: unknown;
  by: string;
  status: string;
  scores?: number[];
  feedback?: string;
  ts: number;
}

/** Report for an HE exam-question set: typed answers (or unsent drafts) and any marks so far. */
export function examSetReport(
  course: "he1002" | "he1004",
  meta: { id: string; startedAt: number },
  title: string,
  ids: string[],
  attempts: Record<string, ExamAttemptLike>,
  drafts: Record<string, string>,
): AttemptReport {
  const answers: Record<string, string> = {};
  const marks: Record<string, { scores?: number[]; feedback?: string; by: string; status: string; hadImage?: boolean }> = {};
  let done = 0;
  let last = 0;
  for (const id of ids) {
    const a = attempts[id];
    // Only attempts made during this set count; older ones belong to an earlier session.
    if (a && a.ts >= meta.startedAt) {
      answers[id] = a.answer;
      marks[id] = { scores: a.scores, feedback: a.feedback, by: a.by, status: a.status, hadImage: a.hadImage || !!a.image };
      if (a.status === "done") done++;
      last = Math.max(last, a.ts);
    } else if (drafts[id]) answers[id] = drafts[id];
  }
  const finished = ids.length > 0 && done === ids.length;
  return {
    id: meta.id,
    course,
    kind: "exam-set",
    title,
    itemIds: ids,
    state: { answers, marks, submitted: Object.keys(marks) },
    status: finished ? "finished" : "in_progress",
    startedAt: meta.startedAt,
    finishedAt: finished ? last : null,
  };
}

/** Report for a quiz/practice run held in React state (responses keyed by position in `ids`). */
export function sessionReport(o: {
  course: string;
  kind: "quiz" | "practice";
  run: { id: string; startedAt: number };
  title: string;
  ids: string[];
  resp: Record<number, unknown>;
  marks?: Record<number, unknown>;
  /** Positions whose answers have been checked (revealed). */
  checked: number[];
  done: boolean;
}): AttemptReport {
  const byId = (r: Record<number, unknown> | undefined) => {
    const out: Record<string, unknown> = {};
    for (const [i, v] of Object.entries(r ?? {})) {
      const id = o.ids[Number(i)];
      if (id !== undefined && v !== undefined) out[id] = v;
    }
    return out;
  };
  return {
    id: o.run.id,
    course: o.course,
    kind: o.kind,
    title: o.title,
    itemIds: o.ids,
    state: { answers: byId(o.resp), marks: byId(o.marks), checked: o.checked.map((i) => o.ids[i]).filter(Boolean) },
    status: o.done ? "finished" : "in_progress",
    startedAt: o.run.startedAt,
    finishedAt: null,
  };
}

/** Report for a coding problem's working draft (one row per problem, updated as you edit and run). */
export function codeReport(
  course: "sc1001" | "sc1002" | "sc1005",
  slug: string,
  title: string,
  code: string,
  starter: string,
  lastRun: { summary?: string | null; passed?: number; total?: number } | null,
): AttemptReport | null {
  if (code === starter && !lastRun) return null; // nothing written yet
  return {
    id: `${course}-code-${slug}`,
    course,
    kind: "code",
    title,
    itemIds: [`code:${slug}`],
    state: {
      code: { [slug]: code },
      coding: lastRun?.total ? { [slug]: { passed: lastRun.passed ?? 0, total: lastRun.total } } : {},
      lastRun: lastRun?.summary ? lastRun.summary.slice(0, 4000) : null,
    },
    status: "in_progress",
    startedAt: 0, // the server keeps the first push's time
  };
}
