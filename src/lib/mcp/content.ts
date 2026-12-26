// One normalized view over the seven course banks, for the study MCP (lookups + vetting) and for
// scripts/rag-ingest.ts (notes chunks). Pure data: no React, no browser APIs.

import { getBank as getLaBank } from "@/lib/bank";
import { lessons as LA_LESSONS } from "@/data/lessons";
import { TOPICS as LA_TOPICS } from "@/lib/topics";
import type { Question as LaQuestion } from "@/lib/types";

import { getProblems as getScProblems, getScBank } from "@/lib/sc1001/bank";
import { SC_TOPICS } from "@/lib/sc1001/topics";
import type { CodingProblem, ScQuestion } from "@/lib/sc1001/types";

import { ALL_CARDS as AI_CARDS, ALL_QUESTIONS as AI_QUESTIONS, DATA as AI_DATA, PROBLEMS as AI_PROBLEMS } from "@/data/sc1002";
import { SOURCES as AI_SOURCES } from "@/lib/sc1002/sources";
import { TOPICS as AI_TOPICS } from "@/lib/sc1002/topics";

import { getBank as getDlBank } from "@/lib/sc1005/bank";
import { LESSONS as DL_LESSONS } from "@/data/sc1005/lessons";
import { VERILOG_PROBLEMS } from "@/data/sc1005/code";
import { TOPICS as DL_TOPICS } from "@/lib/sc1005/topics";
import type { Figure as DlFigure, Question as DlQuestion, VerilogProblem } from "@/lib/sc1005/types";

import { ALL_CARDS as HP_CARDS, ALL_QUESTIONS as HP_QUESTIONS, DATA as HP_DATA, type TQuestion as HpQuestion } from "@/data/hp1000";
import { TOPICS as HP_TOPICS } from "@/lib/hp1000/topics";

import { ALL_CARDS as M_CARDS, ALL_EXAM as M_EXAM, ALL_FORMULAS as M_FORMULAS, ALL_QUIZ as M_QUIZ, DATA as M_DATA } from "@/data/he1002";
import { TOPICS as M_TOPICS } from "@/lib/he1002/topics";
import type { Graph } from "@/lib/he1002/types";

import { ALL_CARDS as E_CARDS, ALL_EXAM as E_EXAM, ALL_QUIZ as E_QUIZ, DATA as E_DATA } from "@/data/he1004";
import { TOPICS as E_TOPICS } from "@/lib/he1004/topics";
import type { Figure as EFigure } from "@/lib/he1004/types";

export const COURSES = {
  sc1004: "SC1004 Linear Algebra",
  sc1001: "SC1001 Introduction to Computational Thinking (Python)",
  sc1002: "SC1002 AI Foundation",
  sc1005: "SC1005 Digital Logic",
  hp1000: "HP1000 Introduction to Psychology",
  he1002: "HE1002 Macroeconomics",
  he1004: "HE1004 Mathematics for Economics",
} as const;
export type Course = keyof typeof COURSES;
export const isCourse = (c: unknown): c is Course => typeof c === "string" && c in COURSES;

/** How an item is answered, which decides how it is vetted. */
export type ItemKind = "mcq" | "tfn" | "short" | "fill" | "open" | "written" | "exam" | "select" | "card" | "formula" | "code-python" | "code-verilog";

export interface RubricPoint {
  point: string;
  marks: number;
}

export interface Item {
  course: Course;
  id: string;
  kind: ItemKind;
  topic: string;
  topicName: string;
  subtopic?: string;
  /** The question as the student sees it (options, code and figures written out). */
  prompt: string;
  options?: string[];
  /** The expected answer, readable. */
  answer: string;
  /** Worked solution / explanation / model answer. */
  solution: string;
  rubric?: RubricPoint[];
  marks: number;
  /** Where in the course materials this comes from (slides, tutorial, past paper), if recorded. */
  citation?: string;
  /** The original bank object, for the graders. */
  raw: unknown;
}

// ---------------------------------------------------------------- text helpers

/** Readable plain text: keeps $math$ and code, drops bold markers. */
export const plain = (s: string | undefined | null) => (s ?? "").replace(/\*\*(.+?)\*\*/g, "$1").trim();

const lettered = (opts: string[]) => opts.map((o, i) => `(${String.fromCharCode(65 + i)}) ${plain(o)}`).join("\n");
const letter = (i: number) => String.fromCharCode(65 + i);
const table = (rows: (string | number)[][], head?: string[]) => {
  const all = head ? [head, ...rows] : rows;
  if (!all.length) return "";
  const line = (r: (string | number)[]) => `| ${r.map((c) => String(c)).join(" | ")} |`;
  return [line(all[0]), `|${all[0].map(() => "---").join("|")}|`, ...all.slice(1).map(line)].join("\n");
};

function dlFigure(f: DlFigure): string {
  const cap = "caption" in f && f.caption ? ` (${f.caption})` : "";
  switch (f.kind) {
    case "table":
      return `Table${cap}:\n${table(f.rows, f.head)}`;
    case "kmap":
      return `K-map over ${f.vars.join(", ")}${cap}: values by minterm index = ${f.values}${f.groups?.length ? `; groups ${f.groups.join(", ")}` : ""}`;
    case "wave":
      return `Waveform${cap}: ${f.signals.map((s) => `${s.name}=${s.wave}${s.data ? ` [${s.data.join(",")}]` : ""}`).join("; ")}`;
    case "circuit":
      return `Circuit${cap}: inputs ${f.circuit.inputs.join(", ")}; ${f.circuit.gates.map((g) => `${g.id}=${g.type}(${g.in.join(",")})`).join("; ")}${f.circuit.outputs ? `; outputs ${f.circuit.outputs.join(", ")}` : ""}`;
    case "fsm":
      return `State diagram${cap}: states ${f.states.map((s) => s.label ?? s.id).join(", ")}${f.initial ? ` (initial ${f.initial})` : ""}; transitions ${f.edges.map((e) => `${e.from}→${e.to}${e.label ? ` [${e.label}]` : ""}`).join("; ")}`;
    case "svg":
      return `[diagram${cap}]`;
  }
}
const dlFigures = (fs?: DlFigure[]) => (fs?.length ? "\n" + fs.map(dlFigure).join("\n") : "");

const graph = (g: Graph) =>
  `Diagram${g.title ? ` "${g.title}"` : ""}: x = ${g.x}, y = ${g.y}; lines ${g.lines.map((l) => `${l.label}${l.dashed ? " (dashed)" : ""}`).join(", ")}${g.caption ? ` — ${g.caption}` : ""}`;
const eFigure = (f: EFigure) =>
  f.kind === "venn"
    ? `Venn diagram of ${f.sets.join(", ")}${f.shade.length ? `, shaded ${f.shade.join(", ")}` : ""}${f.caption ? ` — ${f.caption}` : ""}`
    : `Graph${f.title ? ` "${f.title}"` : ""}: ${(f.curves ?? []).map((c) => `${c.label ?? "y"} = ${c.f}`).join("; ")}${f.caption ? ` — ${f.caption}` : ""}`;

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
const sumMarks = (r: RubricPoint[]) => r.reduce((s, x) => s + x.marks, 0);

// ---------------------------------------------------------------- per-course items

function laItems(): Item[] {
  const name = new Map(LA_TOPICS.map((t) => [t.id as string, t.name]));
  return getLaBank().map((q: LaQuestion) => ({
    course: "sc1004",
    id: q.id,
    kind: q.kind,
    topic: q.topic,
    topicName: name.get(q.topic) ?? q.topic,
    subtopic: q.subtopic,
    prompt: `${plain(q.prompt)}\n${lettered(q.options)}`,
    options: q.options,
    answer: `(${letter(q.answer)}) ${plain(q.options[q.answer])}`,
    solution: plain(q.solution),
    marks: 1,
    citation: q.ref,
    raw: q,
  }));
}

const codeBlock = (code?: string, lang = "") => (code ? `\n\`\`\`${lang}\n${code}\n\`\`\`` : "");

function scItems(): Item[] {
  const name = new Map(SC_TOPICS.map((t) => [t.id as string, t.name]));
  const qs = getScBank().map((q: ScQuestion): Item => {
    const base = {
      course: "sc1001" as const,
      id: q.id,
      topic: q.topic,
      topicName: name.get(q.topic) ?? q.topic,
      subtopic: q.subtopic,
      raw: q,
    };
    const stem = `${plain(q.prompt)}${codeBlock(q.code, "python")}`;
    if (q.kind === "mcq")
      return { ...base, kind: "mcq", prompt: `${stem}\n${lettered(q.options)}`, options: q.options, answer: `(${letter(q.answer)}) ${plain(q.options[q.answer])}`, solution: plain(q.solution), marks: 1 };
    if (q.kind === "short") return { ...base, kind: "short", prompt: stem, answer: q.accept.join("  OR  "), solution: plain(q.solution), marks: 1 };
    return { ...base, kind: "open", prompt: stem, answer: plain(q.modelAnswer), solution: `${plain(q.modelAnswer)}\n\n${plain(q.solution)}`, rubric: q.rubric, marks: sumMarks(q.rubric) };
  });
  const ps = getScProblems().map((p) => pythonProblem("sc1001", p, p.topics[0], p.topics.map((t) => name.get(t) ?? t).join(", ")));
  return [...qs, ...ps];
}

function pythonProblem(course: Course, p: Omit<CodingProblem, "topics">, topic: string, topicName: string): Item {
  return {
      course,
      id: `code:${p.slug}`,
      kind: "code-python",
      topic,
      topicName,
      subtopic: p.title,
      prompt: `${p.title}\n\n${plain(p.statement)}\n\nInput: ${plain(p.inputFormat)}\nOutput: ${plain(p.outputFormat)}\nConstraints: ${plain(p.constraints)}\n\n${p.samples
        .map((s, i) => `Sample ${i + 1}\ninput:\n${s.input}\noutput:\n${s.output}${s.explanation ? `\n${plain(s.explanation)}` : ""}`)
        .join("\n\n")}`,
      answer: "Passes all hidden test cases.",
      solution: `Reference solution:${codeBlock(p.reference, "python")}`,
      marks: p.tests.length,
      raw: p,
  };
}

/** SC1002 facts come from public sources (the course had no notes yet), so items cite their topic's list. */
function aiItems(): Item[] {
  const name = new Map(AI_TOPICS.map((t) => [t.id as string, t.name]));
  const qs = AI_QUESTIONS.map((q): Item => {
    const base = { course: "sc1002" as const, id: q.id, topic: q.topic, topicName: name.get(q.topic) ?? q.topic, subtopic: q.sub, marks: 1, solution: plain(q.explain), raw: q };
    const stem = `${plain(q.prompt)}${codeBlock(q.code, "python")}`;
    if (q.kind === "mcq") return { ...base, kind: "mcq", prompt: `${stem}\n${lettered(q.options)}`, options: q.options, answer: `(${letter(q.answer)}) ${plain(q.options[q.answer])}` };
    // `verify` makes the shared short-answer grader compare printed output exactly.
    return { ...base, kind: "short", prompt: stem, answer: q.accept.join("  OR  "), raw: { ...q, kind: "short", verify: true } };
  });
  const cards = AI_CARDS.map((c): Item => ({ course: "sc1002", id: c.id, kind: "card", topic: c.topic, topicName: name.get(c.topic) ?? c.topic, prompt: plain(c.front), answer: plain(c.back), solution: plain(c.why), marks: 1, raw: c }));
  return [...qs, ...cards, ...AI_PROBLEMS.map((p) => pythonProblem("sc1002", p, p.topic, name.get(p.topic) ?? p.topic))];
}

function dlItems(): Item[] {
  const name = new Map(DL_TOPICS.map((t) => [t.id as string, t.name]));
  const qs = getDlBank().map((q: DlQuestion): Item => {
    const base = {
      course: "sc1005" as const,
      id: q.id,
      topic: q.topic,
      topicName: name.get(q.topic) ?? q.topic,
      subtopic: q.subtopic,
      citation: q.source,
      raw: q,
    };
    const stem = `${plain(q.prompt)}${codeBlock(q.code, "verilog")}${dlFigures(q.figures)}`;
    const sol = `${plain(q.solution)}${dlFigures(q.solutionFigures)}`;
    if (q.kind === "mcq") return { ...base, kind: "mcq", prompt: `${stem}\n${lettered(q.options)}`, options: q.options, answer: `(${letter(q.answer)}) ${plain(q.options[q.answer])}`, solution: sol, marks: 1 };
    if (q.kind === "short") {
      const how = q.match === "expr" ? ` (any equivalent expression${q.minimal ? " with no more literals" : ""})` : q.match === "number" ? " (numeric)" : "";
      return { ...base, kind: "short", prompt: stem, answer: q.accept.join("  OR  ") + how, solution: sol, marks: 1 };
    }
    return { ...base, kind: "open", prompt: stem, answer: plain(q.modelAnswer), solution: `${plain(q.modelAnswer)}${dlFigures(q.modelFigures)}\n\n${sol}`, rubric: q.rubric, marks: sumMarks(q.rubric) };
  });
  const ps = VERILOG_PROBLEMS.map(
    (p: VerilogProblem): Item => ({
      course: "sc1005",
      id: `code:${p.slug}`,
      kind: "code-verilog",
      topic: p.topic,
      topicName: name.get(p.topic) ?? p.topic,
      subtopic: p.title,
      prompt: `${p.title}\n\n${plain(p.statement)}${dlFigures(p.figures)}\n\nTop module: ${p.top}${p.requires ? `\nRequirements: ${JSON.stringify(p.requires)}` : ""}\nStarter:${codeBlock(p.starter, "verilog")}`,
      answer: "Matches the reference design on every test and meets the structure requirements.",
      solution: `Reference design:${codeBlock(p.reference, "verilog")}${p.explanation ? `\n\n${plain(p.explanation)}` : ""}`,
      marks: p.tests.length,
      citation: p.source,
      raw: p,
    }),
  );
  return [...qs, ...ps];
}

function fillAnswer(answers: string[][]) {
  return answers.map((alts, i) => `blank ${i + 1}: ${alts.join(" / ")}`).join("; ");
}

function hpItems(): Item[] {
  const name = new Map(HP_TOPICS.map((t) => [t.id as string, t.name]));
  const qs = HP_QUESTIONS.map((q: HpQuestion): Item => {
    const base = { course: "hp1000" as const, id: q.id, topic: q.topic, topicName: name.get(q.topic) ?? q.topic, subtopic: q.sub, citation: q.official ? "Official practice question" : undefined, raw: q };
    if (q.kind === "mcq")
      return { ...base, kind: "mcq", prompt: `${plain(q.prompt)}\n${lettered(q.options)}`, options: q.options, answer: `(${letter(q.answer)}) ${plain(q.options[q.answer])}`, solution: plain(q.explain), marks: 1 };
    if (q.kind === "fill") return { ...base, kind: "fill", prompt: plain(q.prompt), answer: fillAnswer(q.answers), solution: plain(q.explain), marks: q.answers.length };
    return {
      ...base,
      kind: "written",
      prompt: plain(q.prompt),
      answer: q.points.map((p) => `- ${plain(p)}`).join("\n"),
      solution: plain(q.explain),
      rubric: q.points.map((p) => ({ point: plain(p), marks: q.marks / q.points.length })),
      marks: q.marks,
    };
  });
  const cards = HP_CARDS.map(
    (c): Item => ({ course: "hp1000", id: c.id, kind: "card", topic: c.topic, topicName: name.get(c.topic) ?? c.topic, prompt: plain(c.scenario), answer: plain(c.answer), solution: plain(c.why), marks: 1, raw: c }),
  );
  return [...qs, ...cards];
}

function heItems(course: "he1002" | "he1004"): Item[] {
  const topics = course === "he1002" ? M_TOPICS : E_TOPICS;
  const name = new Map(topics.map((t) => [t.id as string, t.name]));
  const quiz = (course === "he1002" ? M_QUIZ : E_QUIZ).map((q): Item => {
    const base = { course, id: q.id, topic: q.topic, topicName: name.get(q.topic) ?? q.topic, subtopic: q.sub, raw: q };
    if (q.kind === "mcq")
      return { ...base, kind: "mcq", prompt: `${plain(q.prompt)}\n${lettered(q.options)}`, options: q.options, answer: `(${letter(q.answer)}) ${plain(q.options[q.answer])}`, solution: plain(q.explain), marks: 1 };
    return { ...base, kind: "fill", prompt: plain(q.prompt), answer: fillAnswer(q.answers), solution: plain(q.explain), marks: q.answers.length };
  });
  const exam = (course === "he1002" ? M_EXAM : E_EXAM).map((q): Item => {
    const m = q as (typeof M_EXAM)[number];
    const e = q as (typeof E_EXAM)[number];
    const parts = m.parts?.length ? "\n" + m.parts.map((p) => `(${p.label}) ${plain(p.prompt)} [${p.marks} marks]`).join("\n") : "";
    const statements = e.statements?.length ? "\n" + e.statements.map((s, i) => `(${ROMAN[i]}) ${plain(s)}`).join("\n") : "";
    const figs = [...(m.diagram ?? []).map(graph), ...(e.figures ?? []).map(eFigure)];
    const isSelect = course === "he1004" && e.kind === "select";
    const answer = isSelect
      ? `Wrong statements: ${(e.wrong ?? []).map((i) => ROMAN[i]).join(", ") || "none"}`
      : m.tf !== undefined
        ? `${m.tf ? "True" : "False"}${q.answer ? ` — ${plain(q.answer)}` : ""}`
        : plain(q.answer) || plain(q.model);
    return {
      course,
      id: q.id,
      kind: isSelect ? "select" : "exam",
      topic: q.topic,
      topicName: name.get(q.topic) ?? q.topic,
      subtopic: `${q.sub}${course === "he1002" ? ` (${m.section})` : ` (${e.kind})`}`,
      prompt: `${plain(q.prompt)}${parts}${statements}${figs.length ? "\n" + figs.join("\n") : ""}`,
      answer,
      solution: plain(q.model),
      rubric: q.rubric,
      marks: q.marks,
      citation: q.source,
      raw: q,
    };
  });
  const cards = (course === "he1002" ? M_CARDS : E_CARDS).map(
    (c): Item => ({ course, id: c.id, kind: "card", topic: c.topic, topicName: name.get(c.topic) ?? c.topic, prompt: plain(c.front), answer: plain(c.back), solution: plain(c.why), marks: 1, raw: c }),
  );
  const formulas =
    course === "he1002"
      ? M_FORMULAS.map(
          (f): Item => ({ course, id: f.id, kind: "formula", topic: f.topic, topicName: name.get(f.topic) ?? f.topic, subtopic: f.section, prompt: f.name, answer: f.expr, solution: plain(f.note), marks: 0, raw: f }),
        )
      : [];
  return [...quiz, ...exam, ...cards, ...formulas];
}

// ---------------------------------------------------------------- lookup

const BUILDERS: Record<Course, () => Item[]> = {
  sc1004: laItems,
  sc1001: scItems,
  sc1002: aiItems,
  sc1005: dlItems,
  hp1000: hpItems,
  he1002: () => heItems("he1002"),
  he1004: () => heItems("he1004"),
};
const cache = new Map<Course, Map<string, Item>>();

export function itemsOf(course: Course): Map<string, Item> {
  let m = cache.get(course);
  if (!m) {
    m = new Map(BUILDERS[course]().map((it) => [it.id, it]));
    cache.set(course, m);
  }
  return m;
}

/** Look an item up by id. Coding problems are `code:<slug>`; a bare slug also works. */
export function getItem(course: Course, id: string): Item | undefined {
  const m = itemsOf(course);
  return m.get(id) ?? m.get(`code:${id}`);
}

/** The item as shown to the student, without the answer. */
export function publicView(it: Item) {
  return { course: it.course, id: it.id, kind: it.kind, topic: it.topicName, subtopic: it.subtopic, marks: it.marks, prompt: it.prompt, citation: it.citation };
}
/** Everything, for marking / tutoring. */
export function fullView(it: Item) {
  return { ...publicView(it), answer: it.answer, solution: it.solution, rubric: it.rubric };
}

// ---------------------------------------------------------------- notes chunks (RAG)

export interface Chunk {
  course: Course;
  sourceKind: "lesson" | "question" | "card" | "formula";
  sourceRef: string;
  title: string;
  citation?: string;
  content: string;
}

const MAX_CHUNK = 1400;

/** Split long text on paragraph boundaries into pieces of at most MAX_CHUNK characters. */
function split(text: string): string[] {
  if (text.length <= MAX_CHUNK) return [text];
  const out: string[] = [];
  let cur = "";
  for (const para of text.split(/\n(?=\S)/)) {
    if (cur && cur.length + para.length + 1 > MAX_CHUNK) {
      out.push(cur);
      cur = "";
    }
    cur = cur ? `${cur}\n${para}` : para;
    while (cur.length > MAX_CHUNK * 1.5) {
      out.push(cur.slice(0, MAX_CHUNK));
      cur = cur.slice(MAX_CHUNK);
    }
  }
  if (cur) out.push(cur);
  return out;
}

function pushSplit(out: Chunk[], c: Chunk) {
  const parts = split(c.content);
  parts.forEach((content, i) => out.push({ ...c, sourceRef: parts.length > 1 ? `${c.sourceRef}#${i + 1}` : c.sourceRef, content }));
}

/** Lesson-style notes, one chunk per section (split when long). */
function lessonChunks(): Chunk[] {
  const out: Chunk[] = [];
  const laName = new Map(LA_TOPICS.map((t) => [t.id as string, t.name]));
  const dlName = new Map(DL_TOPICS.map((t) => [t.id as string, t.name]));
  type Sec = {
    title: string;
    intuition: string;
    keyIdeas: string[];
    formulas?: string[];
    example?: { problem: string; steps: string[]; answer: string; figures?: DlFigure[] };
    pitfalls?: string[];
    recall: { q: string; a: string }[];
    refs?: string[];
    figures?: DlFigure[];
    code?: { title?: string; code: string }[];
  };
  const fromLesson = (course: Course, topic: string, topicName: string, l: { bigPicture: string; sections: Sec[]; playbook: string[] }) => {
    const crumb = `${COURSES[course]} › ${topicName}`;
    pushSplit(out, { course, sourceKind: "lesson", sourceRef: `lesson:${topic}#overview`, title: `${crumb} › Overview`, content: `${plain(l.bigPicture)}\n\nExam playbook:\n${l.playbook.map((p) => `- ${plain(p)}`).join("\n")}` });
    l.sections.forEach((s, i) => {
      const body = [
        plain(s.intuition),
        s.keyIdeas.map((k) => `- ${plain(k)}`).join("\n"),
        s.formulas?.length ? `Formulas:\n${s.formulas.map((f) => `$$${f}$$`).join("\n")}` : "",
        s.figures?.length ? dlFigures(s.figures).trim() : "",
        s.code?.length ? s.code.map((c) => `${c.title ?? "Code"}:${codeBlock(c.code, "verilog")}`).join("\n") : "",
        s.example ? `Worked example: ${plain(s.example.problem)}${dlFigures(s.example.figures)}\n${s.example.steps.map((x, k) => `${k + 1}. ${plain(x)}`).join("\n")}\nAnswer: ${plain(s.example.answer)}` : "",
        s.pitfalls?.length ? `Common mistakes:\n${s.pitfalls.map((p) => `- ${plain(p)}`).join("\n")}` : "",
        s.recall.length ? `Recall:\n${s.recall.map((r) => `Q: ${plain(r.q)}\nA: ${plain(r.a)}`).join("\n")}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
      pushSplit(out, { course, sourceKind: "lesson", sourceRef: `lesson:${topic}#${i + 1}`, title: `${crumb} › ${plain(s.title)}`, citation: s.refs?.join("; "), content: body });
    });
  };
  for (const l of LA_LESSONS) fromLesson("sc1004", l.topic, laName.get(l.topic) ?? l.topic, l);
  for (const l of DL_LESSONS) fromLesson("sc1005", l.topic, dlName.get(l.topic) ?? l.topic, l);

  // HP1000 / HE1002 / HE1004 content pages: titled sections of points, tables, formulas, worked problems.
  type HSec = { cells?: { title: string; intro: string; code: string }[]; sources?: (keyof typeof AI_SOURCES)[]; title: string; intro?: string; points: { term?: string; text: string; eg?: string }[]; table?: string[][]; formulas?: { name: string; expr?: string; tex?: string; note?: string }[]; worked?: { problem: string; solution: string; source?: string }[]; diagrams?: Graph[]; figures?: EFigure[] };
  const fromSections = (course: Course, data: { id: string; sections: HSec[] }[], topics: { id: string; name: string }[]) => {
    const name = new Map(topics.map((t) => [t.id, t.name]));
    for (const d of data)
      d.sections.forEach((s, i) => {
        const body = [
          plain(s.intro),
          s.points.map((p) => `- ${p.term ? `${plain(p.term)}: ` : ""}${plain(p.text)}${p.eg ? ` (e.g. ${plain(p.eg)})` : ""}`).join("\n"),
          s.table?.length ? table(s.table) : "",
          s.cells?.length ? s.cells.map((c) => `${c.title}: ${plain(c.intro)}${codeBlock(c.code, "python")}`).join("\n\n") : "",
          s.formulas?.length ? `Formulas:\n${s.formulas.map((f) => `- ${f.name}: $${f.expr ?? f.tex}$${f.note ? ` — ${plain(f.note)}` : ""}`).join("\n")}` : "",
          s.diagrams?.length ? s.diagrams.map(graph).join("\n") : "",
          s.figures?.length ? s.figures.map(eFigure).join("\n") : "",
          s.worked?.length ? s.worked.map((w) => `Worked problem${w.source ? ` (${w.source})` : ""}: ${plain(w.problem)}\nSolution: ${plain(w.solution)}`).join("\n\n") : "",
        ]
          .filter(Boolean)
          .join("\n\n");
        pushSplit(out, { course, sourceKind: "lesson", sourceRef: `lesson:${d.id}#${i + 1}`, title: `${COURSES[course]} › ${name.get(d.id) ?? d.id} › ${plain(s.title)}`, citation: s.sources?.map((x) => AI_SOURCES[x].title).join("; "), content: body });
      });
  };
  fromSections("sc1002", AI_DATA as unknown as { id: string; sections: HSec[] }[], AI_TOPICS);
  fromSections("hp1000", HP_DATA as unknown as { id: string; sections: HSec[] }[], HP_TOPICS);
  fromSections("he1002", M_DATA as unknown as { id: string; sections: HSec[] }[], M_TOPICS);
  fromSections("he1004", E_DATA as unknown as { id: string; sections: HSec[] }[], E_TOPICS);
  return out;
}

/** Questions with their worked solutions, flashcards and formulas: also notes, in Q&A form. */
function itemChunks(): Chunk[] {
  const out: Chunk[] = [];
  for (const course of Object.keys(COURSES) as Course[])
    for (const it of itemsOf(course).values()) {
      // Generated SC1004 drills repeat the same method with new numbers; the lessons cover them.
      if (course === "sc1004" && (it.raw as LaQuestion).source === "generated") continue;
      const kind = it.kind === "card" ? "card" : it.kind === "formula" ? "formula" : "question";
      const content =
        kind === "formula"
          ? `${it.prompt}: $${it.answer}$${it.solution ? `\n${it.solution}` : ""}`
          : `Question: ${it.prompt}\n\nAnswer: ${it.answer}\n\nExplanation: ${it.solution}${it.rubric ? `\n\nMarking points:\n${it.rubric.map((r) => `- ${plain(r.point)} [${r.marks}]`).join("\n")}` : ""}`;
      pushSplit(out, {
        course,
        sourceKind: kind,
        sourceRef: `${kind === "question" ? "q" : kind}:${it.id}`,
        title: `${COURSES[course]} › ${it.topicName}${it.subtopic ? ` › ${it.subtopic}` : ""} › ${it.id}`,
        citation: it.citation,
        content,
      });
    }
  return out;
}

export function allChunks(): Chunk[] {
  return [...lessonChunks(), ...itemChunks()];
}
