// The study MCP server: tools over the user's current tab, their test attempts, the question banks
// and the notes index. Built per request around the verified user id (never taken from tool input).

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { COURSES, fullView, getItem, isCourse, publicView, type Course } from "./content";
import { answerIn, currentView, latestAnswerFor, listAttempts, onScreenIds, resolveAttempt, vetAttempt, type AttemptRow } from "./attempts";
import { searchNotes } from "./rag";
import { vet } from "./vet";

export const INSTRUCTIONS = `You are a study tutor for the student's NTU courses (${Object.values(COURSES).join("; ")}), connected to their study website.

Grounding rules (strict):
- Answer only from what these tools return: the question bank (questions, answers, worked solutions, rubrics) and search_notes passages from the student's course notes. Do not add facts, methods, terms or examples that are not in them.
- Cite where an explanation comes from using the "citation" / "title" fields (e.g. "Slides 4.2 p12", "Problem Set 1 Q2"). If the notes don't cover something, say so plainly instead of filling the gap from general knowledge.
- Use the course's own notation (e.g. j for the imaginary unit in SC1004).

Workflow:
- "What am I looking at / explain this" → get_current_view, then search_notes for the concepts involved.
- "Check / mark my test" → get_attempt (current, latest, or an id from list_attempts). Verdicts marked "correct/partial/incorrect" come from the site's own graders and are authoritative; items with "needs_marking" must be marked by you strictly against the rubric and model answer, point by point.
- "Is this answer right?" → vet_answer.
- "Hint" → get_hint. Never reveal the final answer, the correct option, or the reference code in a hint, and don't quote the solution; give the smallest nudge that unblocks the student, going further only at higher levels.`;

const json = (x: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(x, null, 1) }] });
const fail = (msg: string) => ({ content: [{ type: "text" as const, text: msg }], isError: true });
const RO = { readOnlyHint: true, openWorldHint: false } as const;
const courseEnum = z.enum(Object.keys(COURSES) as [Course, ...Course[]]);

function attemptSummary(a: AttemptRow) {
  const answered = a.itemIds.filter((id) => {
    const v = answerIn(a, id);
    return v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.some((x) => x));
  }).length;
  return { id: a.id, course: a.course, kind: a.kind, title: a.title, status: a.status, questions: a.itemIds.length, answered, startedAt: a.startedAt, finishedAt: a.finishedAt, updatedAt: a.updatedAt };
}

async function courseFor(uid: string, course?: string | null): Promise<Course | null> {
  if (course && isCourse(course)) return course;
  const v = await currentView(uid);
  return v?.course ?? null;
}

export function createStudyServer(uid: string) {
  const server = new McpServer({ name: "study-buddy", version: "1.0.0" }, { instructions: INSTRUCTIONS });

  server.registerTool(
    "get_current_view",
    {
      title: "What I'm looking at",
      description:
        "The page the student has open on the study site right now: course, mode (quiz, mock, practice, flashcards, code…), the questions on screen (without answers), and the test attempt it belongs to. Use first for 'this question' / 'this page'.",
      inputSchema: {},
      annotations: RO,
    },
    async () => {
      const v = await currentView(uid);
      if (!v) return fail("No page reported yet. The student needs to be signed in on the study site with the tab open.");
      const ids = onScreenIds(v);
      const onScreen = v.course ? ids.map((id) => getItem(v.course!, id)).filter((x) => !!x).map((x) => publicView(x!)) : [];
      const attemptId = typeof v.context.attemptId === "string" ? v.context.attemptId : null;
      const attempt = attemptId ? await resolveAttempt(uid, attemptId) : null;
      return json({
        page: { path: v.path, title: v.pageTitle, course: v.course, courseName: v.course ? COURSES[v.course] : null, context: v.context },
        updatedAt: v.updatedAt,
        stale: v.stale ? "This report is old or the tab is in the background; the student may have moved on." : false,
        onScreen,
        attempt: attempt ? attemptSummary(attempt) : null,
        note: v.context.revealed ? "Answers for the questions on screen are already revealed on the page." : undefined,
      });
    },
  );

  server.registerTool(
    "get_question",
    {
      title: "Get a question",
      description: "Look up a question, flashcard, formula or coding problem by course and id (coding problems: 'code:<slug>'). Answers and solutions only when include_solution is true.",
      inputSchema: { course: courseEnum, id: z.string().min(1).max(120), include_solution: z.boolean().default(false) },
      annotations: RO,
    },
    async ({ course, id, include_solution }) => {
      const it = getItem(course, id);
      if (!it) return fail(`No item ${id} in ${course}.`);
      return json(include_solution ? fullView(it) : publicView(it));
    },
  );

  server.registerTool(
    "list_attempts",
    {
      title: "List my tests",
      description: "The student's recent test attempts (mocks, exam sets, quiz/practice runs, code drafts), newest first, with how many questions were answered.",
      inputSchema: {
        course: courseEnum.optional(),
        status: z.enum(["in_progress", "finished", "abandoned"]).optional(),
        kind: z.enum(["mock", "exam-set", "quiz", "practice", "code"]).optional(),
        limit: z.number().int().min(1).max(50).default(10),
      },
      annotations: RO,
    },
    async ({ course, status, kind, limit }) => {
      const rows = await listAttempts(uid, { course, status, kind, limit });
      return json(rows.length ? rows.map(attemptSummary) : { attempts: [], note: "No attempts synced yet. Attempts sync while signed in on the site." });
    },
  );

  server.registerTool(
    "get_attempt",
    {
      title: "Vet a test",
      description:
        "Vet every answer in one test attempt: 'current' (the test on the open tab, else the newest in-progress one), 'latest' (newest test), or an attempt id from list_attempts. Returns each question, the student's answer, an auto-marked verdict where possible, and the expected answer / solution / rubric for marking the rest.",
      inputSchema: {
        attempt: z.string().min(1).max(120).default("current"),
        course: courseEnum.optional(),
        include_solutions: z.boolean().default(true),
        only: z.enum(["all", "answered", "wrong_or_unmarked"]).default("all"),
      },
      annotations: RO,
    },
    async ({ attempt, course, include_solutions, only }) => {
      const a = await resolveAttempt(uid, attempt, course);
      if (!a) return fail(attempt === "current" ? "No test in progress found. Try attempt='latest' or list_attempts." : `No attempt '${attempt}'.`);
      const { items, summary } = vetAttempt(a, { includeSolutions: include_solutions });
      const shown =
        only === "answered"
          ? items.filter((i) => i.verdict.status !== "unanswered")
          : only === "wrong_or_unmarked"
            ? items.filter((i) => !["correct", "unanswered"].includes(i.verdict.status))
            : items;
      return json({
        attempt: attemptSummary(a),
        summary,
        note: a.status === "in_progress" ? "This test is still in progress: the student may not want answers to unanswered questions revealed." : undefined,
        items: shown,
      });
    },
  );

  server.registerTool(
    "vet_answer",
    {
      title: "Check an answer",
      description:
        "Check one answer. Give `answer` to check something typed in chat (MCQ: a letter; fill-in: blanks separated by |; Select: roman numerals; code: the source). Omit it to check the student's saved answer from their current or latest test. course defaults to the open tab's course.",
      inputSchema: { question_id: z.string().min(1).max(120), course: courseEnum.optional(), answer: z.string().max(20000).optional() },
      annotations: RO,
    },
    async ({ question_id, course, answer }) => {
      const c = await courseFor(uid, course);
      if (!c) return fail("Which course? Pass `course`.");
      const it = getItem(c, question_id);
      if (!it) return fail(`No item ${question_id} in ${c}.`);
      let response: unknown = answer;
      let from = "chat";
      let mark: unknown;
      let extra;
      if (answer === undefined) {
        const found = await latestAnswerFor(uid, c, it.id);
        if (!found) return fail(`No saved answer for ${it.id}. Ask the student for their answer and pass it as \`answer\`.`);
        response = found.answer;
        mark = found.attempt.state.marks?.[it.id];
        const slug = it.id.startsWith("code:") ? it.id.slice(5) : null;
        if (slug) extra = { coding: found.attempt.state.coding?.[slug], lastRun: found.attempt.state.lastRun ?? null };
        from = `attempt ${found.attempt.id} (${found.attempt.status}, updated ${found.attempt.updatedAt})`;
      }
      const verdict = vet(it, response, mark, extra);
      const notes = await searchNotes(`${it.topicName} ${it.subtopic ?? ""} ${it.prompt.slice(0, 300)}`, { course: c, k: 3, kinds: ["lesson"] });
      return json({ answerFrom: from, verdict, question: fullView(it), notes: notes.passages, searchMode: notes.mode });
    },
  );

  server.registerTool(
    "get_hint",
    {
      title: "Hint",
      description:
        "Material for a hint on one question: the question, the student's current answer and whether it is right so far, the relevant notes, and the solution (for you only — never reveal it). Level 1 = a nudge towards the right idea, 2 = name the method / the step they are missing, 3 = walk through the first step. question_id defaults to the question on screen.",
      inputSchema: { question_id: z.string().max(120).optional(), course: courseEnum.optional(), level: z.number().int().min(1).max(3).default(1) },
      annotations: RO,
    },
    async ({ question_id, course, level }) => {
      const v = await currentView(uid);
      const c = course ?? v?.course ?? null;
      if (!c) return fail("Which course? Pass `course`.");
      let id = question_id;
      if (!id && v) {
        const ids = onScreenIds(v);
        if (ids.length === 1) id = ids[0];
        else if (ids.length > 1) return json({ needQuestion: true, onScreen: ids.map((x) => getItem(c, x)).filter(Boolean).map((x) => publicView(x!)), note: "Several questions are on screen: ask which one (or pick the one the student mentions)." });
      }
      if (!id) return fail("No question on screen. Pass question_id.");
      const it = getItem(c, id);
      if (!it) return fail(`No item ${id} in ${c}.`);
      const saved = await latestAnswerFor(uid, c, it.id);
      const slug = it.id.startsWith("code:") ? it.id.slice(5) : null;
      const progress = saved ? vet(it, saved.answer, saved.attempt.state.marks?.[it.id], slug ? { coding: saved.attempt.state.coding?.[slug], lastRun: saved.attempt.state.lastRun ?? null } : undefined) : null;
      const notes = await searchNotes(`${it.topicName} ${it.subtopic ?? ""} ${it.prompt.slice(0, 300)}`, { course: c, k: 4, kinds: ["lesson"] });
      return json({
        level,
        guidance: [
          "Level 1: one or two sentences pointing at the concept or what to look at. No formulas from the solution, no option letters.",
          "Level 2: name the method or rule from the notes and the step the student is missing; you may quote the relevant notes passage.",
          "Level 3: show how to start (the first step only) with the student's own numbers; stop before the answer.",
        ][level - 1],
        question: publicView(it),
        studentSoFar: progress ? { answer: progress.given, status: progress.status, detail: progress.detail } : null,
        notes: notes.passages,
        tutorOnly_doNotReveal: { answer: it.answer, solution: it.solution, rubric: it.rubric },
      });
    },
  );

  server.registerTool(
    "search_notes",
    {
      title: "Search my notes",
      description:
        "Search the course notes (lesson sections, worked examples, formulas, and the question bank's worked solutions) and return the most relevant passages with their source. Use this to ground every explanation.",
      inputSchema: {
        query: z.string().min(2).max(500),
        course: courseEnum.optional(),
        k: z.number().int().min(1).max(12).default(6),
        kinds: z.array(z.enum(["lesson", "question", "card", "formula"])).optional(),
      },
      annotations: RO,
    },
    async ({ query, course, k, kinds }) => {
      const c = course ?? (await courseFor(uid, null));
      const res = await searchNotes(query, { course: c, k, kinds });
      return json({ course: c, ...res, ...(res.passages.length ? {} : { hint: "Nothing found. Try other words, another course, or say the notes don't cover it." }) });
    },
  );

  return server;
}
