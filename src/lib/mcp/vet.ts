// Deterministic answer checks for the study MCP. Reuses each course's own grader, so the verdict
// matches what the site shows. Open / written / exam answers come back as "needs_marking" with the
// rubric, for the client model to mark against.

import { scoreOf as hpScore, type Response as HpResponse } from "@/lib/hp1000/grading";
import type { Question as HpQuestion } from "@/lib/hp1000/types";
import { scoreOf as mScore, type Response as HeResponse } from "@/lib/he1002/grading";
import type { QuizQ as MQuiz } from "@/lib/he1002/types";
import { scoreOf as eScore } from "@/lib/he1004/grading";
import type { ExamQ as EExam, QuizQ as EQuiz } from "@/lib/he1004/types";
import { shortCorrect } from "@/lib/sc1001/grading";
import type { ShortQ as ScShort } from "@/lib/sc1001/types";
import { checkShort } from "@/lib/sc1005/grading";
import type { ShortQ as DlShort, VerilogProblem } from "@/lib/sc1005/types";
import { judge, requirementCount } from "@/lib/sc1005/verilog/testbench";
import type { Item } from "./content";

export type VerdictStatus = "correct" | "partial" | "incorrect" | "unanswered" | "needs_marking" | "not_gradable";

export interface Verdict {
  status: VerdictStatus;
  /** The student's answer, readable. */
  given: string;
  score?: { got: number; max: number };
  /** Why (grader notes, failing tests, existing marks). */
  detail?: string;
}

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
const letter = (i: number) => String.fromCharCode(65 + i);
const round = (n: number) => Math.round(n * 100) / 100;

/** Turn a typed answer ("B", "b)", "2nd option text"…) into an option index when the item is MCQ. */
function asIndex(r: unknown, options: string[]): number | undefined {
  if (typeof r === "number" && Number.isInteger(r)) return r;
  if (typeof r !== "string") return undefined;
  const s = r.trim();
  const m = /^\(?([A-Ja-j])\)?[.):]?$/.exec(s);
  if (m) return m[1].toUpperCase().charCodeAt(0) - 65;
  const i = options.findIndex((o) => o.replace(/\*\*/g, "").trim().toLowerCase() === s.toLowerCase());
  return i >= 0 ? i : undefined;
}

/** Fill-in answers: an array per blank, or one string split on "|" / ";". */
function asBlanks(r: unknown): string[] | undefined {
  if (Array.isArray(r)) return r.map((x) => String(x ?? ""));
  if (typeof r === "string") return r.split(/\s*[|;]\s*/);
  return undefined;
}

const textOf = (r: unknown) => (typeof r === "string" ? r : Array.isArray(r) && typeof r[0] === "string" ? r.join(" | ") : r === undefined || r === null ? "" : JSON.stringify(r));

function fromScore(got: number, max: number, given: string, detail?: string): Verdict {
  return { status: got >= max ? "correct" : got > 0 ? "partial" : "incorrect", given, score: { got: round(got), max }, detail };
}

function blank(given: string): Verdict {
  return { status: "unanswered", given };
}

/** Marks already recorded on the site (AI or self-marked), passed through as context. */
function existingMark(mark: unknown, max: number): string | undefined {
  if (!mark || typeof mark !== "object") return undefined;
  const m = mark as { scores?: number[]; feedback?: string; by?: string; status?: string };
  if (Array.isArray(m.scores)) {
    const got = m.scores.reduce((a, b) => a + (Number(b) || 0), 0);
    return `Marked on the site${m.by ? ` (${m.by})` : ""}: ${round(got)}/${max} [${m.scores.join(", ")}]${m.feedback ? ` — feedback: ${m.feedback}` : ""}`;
  }
  if (Array.isArray(mark)) return `Self-marked on the site: ${(mark as unknown[]).length}/${max} points ticked`;
  if (m.status && m.status !== "done") return `Marking on the site: ${m.status}`;
  return undefined;
}

function vetVerilog(p: VerilogProblem, code: string): Verdict {
  const given = code;
  if (!code.trim() || code.trim() === p.starter.trim()) return blank(given);
  let j;
  try {
    j = judge(p, code, "all");
  } catch (e) {
    return { status: "not_gradable", given, detail: `Simulator error: ${(e as Error).message}` };
  }
  const errs = j.diags.filter((d) => d.severity === "error");
  const notes = j.diags.map((d) => `line ${d.line}: ${d.severity}: ${d.message}`);
  const total = p.tests.length + requirementCount(p);
  if (!j.ok) return { status: "incorrect", given, score: { got: 0, max: total }, detail: `Does not compile or ports don't match.\n${notes.join("\n")}` };
  const passed = j.results.filter((r) => r.pass).length + j.structure.filter((s) => s.ok).length;
  const lines: string[] = [];
  for (const r of j.results.filter((x) => !x.pass).slice(0, 3)) {
    const row = r.rows[r.firstBad];
    const fmt = (o: Record<string, bigint>) =>
      Object.entries(o)
        .map(([k, v]) => `${k}=${v.toString()}`)
        .join(" ");
    lines.push(`Test "${r.name}" fails${r.error ? `: ${r.error}` : ""}${row ? ` at step ${r.firstBad + 1} — inputs ${fmt(row.inputs)}; expected ${fmt(row.exp)}; got ${fmt(row.got)} (wrong: ${row.bad.join(", ")})` : ""}`);
  }
  for (const s of j.structure.filter((x) => !x.ok)) lines.push(`Requirement not met: ${s.label}${s.detail ? ` — ${s.detail}` : ""}`);
  if (errs.length || notes.length) lines.push(...notes);
  return { ...fromScore(passed, total, given), detail: lines.join("\n") || "Passes every test and requirement." };
}

/**
 * Vet one answer. `response` is what the site stored (option index, text, blanks array, code…) or
 * what the student typed in chat. `mark` is any marking the site already recorded for open items.
 */
export function vet(it: Item, response: unknown, mark?: unknown, extra?: { coding?: { passed: number; total: number }; lastRun?: string | null }): Verdict {
  const raw = it.raw;
  switch (it.kind) {
    case "mcq":
    case "tfn": {
      const i = asIndex(response, it.options ?? []);
      if (i === undefined) return blank(textOf(response));
      const given = `(${letter(i)}) ${it.options?.[i] ?? "?"}`;
      const right = (raw as { answer: number }).answer;
      return { ...fromScore(i === right ? 1 : 0, 1, given) };
    }
    case "short": {
      const r = typeof response === "string" ? response : textOf(response);
      if (!r.trim()) return blank(r);
      if (it.course === "sc1005") {
        const v = checkShort(raw as DlShort, r);
        return { ...fromScore(v.ok ? 1 : 0, 1, r), detail: v.note };
      }
      return fromScore(shortCorrect(raw as ScShort, r) ? 1 : 0, 1, r);
    }
    case "fill": {
      const blanks = asBlanks(response);
      if (!blanks || !blanks.some((b) => b.trim())) return blank(textOf(response));
      const given = blanks.join(" | ");
      const s =
        it.course === "hp1000"
          ? hpScore(raw as HpQuestion, blanks as HpResponse)
          : it.course === "he1002"
            ? mScore(raw as MQuiz, blanks as HeResponse)
            : eScore(raw as EQuiz, blanks as HeResponse);
      return fromScore(s.got, s.max, given);
    }
    case "select": {
      const text = textOf(response);
      const picks = [...new Set((text.toLowerCase().match(/\b(?:x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/g) ?? []).map((r) => ROMAN.indexOf(r)))].filter((i) => i >= 0);
      if (!picks.length) return blank(text);
      const wrong = (raw as EExam).wrong ?? [];
      const missed = wrong.filter((w) => !picks.includes(w));
      const extraPicks = picks.filter((p) => !wrong.includes(p));
      const ok = !missed.length && !extraPicks.length;
      return {
        status: ok ? "correct" : "incorrect",
        given: picks.map((p) => ROMAN[p]).join(", "),
        score: ok ? { got: it.marks, max: it.marks } : undefined,
        detail: ok ? undefined : `Missed: ${missed.map((m) => ROMAN[m]).join(", ") || "none"}; picked but actually correct statements: ${extraPicks.map((m) => ROMAN[m]).join(", ") || "none"}. Mark against the rubric for partial credit.`,
      };
    }
    case "open":
    case "written":
    case "exam": {
      const text = textOf(response);
      if (!text.trim()) return blank(text);
      return { status: "needs_marking", given: text, detail: existingMark(mark, it.marks) };
    }
    case "card":
    case "formula": {
      const text = textOf(response);
      return text.trim() ? { status: "needs_marking", given: text, detail: "Compare with the expected answer; flashcards are self-checked on the site." } : blank(text);
    }
    case "code-verilog":
      return vetVerilog(raw as VerilogProblem, textOf(response));
    case "code-python": {
      const code = textOf(response);
      const starter = (raw as { starter: string }).starter;
      if (!code.trim() || code.trim() === starter.trim()) return blank(code);
      const c = extra?.coding;
      return {
        status: "needs_marking",
        given: code,
        score: c ? { got: c.passed, max: c.total } : undefined,
        detail: [c ? `Last submission on the site passed ${c.passed}/${c.total} hidden tests.` : "Not submitted on the site yet (tests only run in the browser).", extra?.lastRun ? `Last run:\n${extra.lastRun}` : ""]
          .filter(Boolean)
          .join("\n"),
      };
    }
  }
}
