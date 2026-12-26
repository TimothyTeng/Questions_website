// SC1008 content types. Text fields use the small markup in components/sc1001/Md.tsx
// (**bold**, `inline code`, "- " bullets, one paragraph per line).

export type Lang = "c" | "cpp";

export type TopicId =
  | "c-basics"
  | "control"
  | "pointers"
  | "arrays"
  | "strings"
  | "structs"
  | "recursion"
  | "linked-lists"
  | "cpp-basics"
  | "classes"
  | "stl"
  | "inheritance";

/** [stdin, expected stdout] */
export type Case = [input: string, output: string];

/** A rule on the student's source (comments stripped), e.g. "must be recursive". */
export interface Rule {
  re: RegExp;
  /** true: the pattern must NOT appear. */
  not?: boolean;
  msg: string;
}

export interface Exercise {
  starter: string;
  solution: string;
  tests: Case[];
  hints: string[];
  rules?: Rule[];
}

export interface Step {
  title: string;
  /** One paragraph or bullet per entry. */
  body: string[];
  /** A complete program to run and change. */
  example?: { code: string; stdin?: string; tryThis?: string };
  task?: Exercise & { prompt: string[] };
}

export interface McqDraft {
  kind: "mcq";
  prompt: string;
  code?: string;
  options: string[];
  answer: number;
  why: string;
  /** Checked by `npm run check:sc1008`: "output" = options[answer] is what `code` prints; "error" = `code` does not compile. */
  verify?: "output" | "error";
}
/** Type the exact output of `code` (always checked against the real compiler). */
export interface OutputDraft {
  kind: "output";
  prompt?: string;
  code: string;
  answer: string;
  why: string;
}
export type QuestionDraft = McqDraft | OutputDraft;
export type Question = QuestionDraft & { id: string; topic: TopicId; lang: Lang };

export interface CardDraft {
  front: string;
  back: string;
  code?: string;
}
export type Card = CardDraft & { id: string; topic: TopicId };

export interface ProblemDraft extends Exercise {
  slug: string;
  title: string;
  difficulty: "easy" | "medium";
  statement: string[];
  /** Set when this is one of NTU's published sample questions. */
  official?: string;
}
export type Problem = ProblemDraft & { topic: TopicId; lang: Lang };

export interface TopicContent {
  /** What you must be able to do. */
  know: string[];
  steps: Step[];
  questions: QuestionDraft[];
  cards: CardDraft[];
  problems: ProblemDraft[];
}
