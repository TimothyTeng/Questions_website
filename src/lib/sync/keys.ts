// Which browser stores follow the account. Each is a localStorage key holding Record<id, QStat>.
export const SYNCED_STORES = [
  "la-ca2-progress-v1", // SC1004 questions
  "sc1001-progress-v1",
  "sc1005-progress-v1",
  "sc1002-progress-v1",
  "sc1002-cards-v1",
  "sc1002-cells-v1",
  "sc1002-code-v1",
  "hp1000-progress-v1",
  "hp1000-cards-v1",
  "he1002-quiz-v1",
  "he1002-cards-v1",
  "he1004-quiz-v1",
  "he1004-cards-v1",
  "sc1008-progress-v1",
  "sc1008-cards-v1",
] as const;
export type SyncedStore = (typeof SYNCED_STORES)[number];

/** SC1001 coding problems: Record<slug, ProblemStat>. */
export const PROBLEMS_KEY = "sc1001-problems-v1";

export const isSyncedStore = (s: unknown): s is SyncedStore =>
  typeof s === "string" && (SYNCED_STORES as readonly string[]).includes(s);

export interface QStat {
  attempts: number;
  correct: number;
  /** Was the most recent attempt correct? */
  last: boolean;
  ts: number;
}
export type Progress = Record<string, QStat>;

export interface ProblemStat {
  best: number;
  total: number;
  ts: number;
}

export interface ViewReport {
  path: string;
  course: string | null;
  pageTitle: string;
  context: Record<string, unknown>;
  visible: boolean;
}

export const ATTEMPT_KINDS = ["mock", "exam-set", "quiz", "practice", "code"] as const;
export type AttemptKind = (typeof ATTEMPT_KINDS)[number];
export type AttemptStatus = "in_progress" | "finished" | "abandoned";

/**
 * One test-like session, mirrored to test_attempts so the study MCP can vet it.
 * `state.answers` is keyed by question id (never by position); other state keys are page-specific
 * (marks, flags, revealed, code, run…). No images.
 */
export interface AttemptReport {
  id: string;
  course: string;
  kind: AttemptKind;
  title?: string | null;
  itemIds: string[];
  state: { answers?: Record<string, unknown> } & Record<string, unknown>;
  status: AttemptStatus;
  startedAt: number;
  finishedAt?: number | null;
}
