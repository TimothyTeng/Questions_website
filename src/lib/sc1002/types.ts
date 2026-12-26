// SC1002 AI Foundation content types.
//
// The course had not started (and had no public syllabus) when this was written, so the topics follow
// the published course description and the facts come from the public sources in ./sources.ts.
// Text fields use the SC1001 markup (components/sc1001/Md.tsx): **bold**, `code`, "- " bullets.

import type { CodingProblem } from "@/lib/sc1001/types";
import type { SourceId } from "./sources";

export type TopicId = "chatgpt-agi" | "ml-basics" | "deep-learning" | "vision" | "language" | "agents" | "coding" | "ethics";

export interface Point {
  term?: string;
  text: string;
  eg?: string;
}

/** A runnable Python cell inside a lesson. Python standard library only. */
export interface Cell {
  /** Unique across the course; also the key of the saved draft. */
  id: string;
  title: string;
  intro: string;
  code: string;
  /** Demo: things to change and re-run. */
  tryIt?: string[];
  /** Exercise: what a correct program prints (checked by `npm run check:sc1002`). */
  expected?: string;
  solution?: string;
  hint?: string;
}

export interface Section {
  title: string;
  intro?: string;
  points: Point[];
  /** First row is the header. */
  table?: string[][];
  cells?: Cell[];
  sources?: SourceId[];
}

export interface Card {
  front: string;
  back: string;
  why: string;
}

interface QBase {
  sub: string;
  prompt: string;
  code?: string;
  explain: string;
}
export interface McqQ extends QBase {
  kind: "mcq";
  options: string[];
  answer: number;
}
/** Type the exact output of `code`; `accept[0]` is checked by running it. */
export interface OutputQ extends QBase {
  kind: "output";
  code: string;
  accept: string[];
}
export type Question = McqQ | OutputQ;

export interface TopicData {
  id: TopicId;
  big: string;
  sections: Section[];
  cards: Card[];
  questions: Question[];
}

export type TCard = Card & { id: string; topic: TopicId };
export type TQuestion = Question & { id: string; topic: TopicId };

export type AiProblem = Omit<CodingProblem, "topics"> & { topic: TopicId };

/** An MCQ written with the right answer first; its position is then rotated so it is not always (A). */
export function mcq(sub: string, prompt: string, options: [string, string, string, string], explain: string, code?: string): McqQ {
  let h = 7;
  for (const c of prompt + options[0]) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const answer = h % 4;
  const wrong = options.slice(1);
  return { kind: "mcq", sub, prompt, code, options: [...wrong.slice(0, answer), options[0], ...wrong.slice(answer)], answer, explain };
}

export const output = (sub: string, prompt: string, code: string, answer: string, explain: string): OutputQ => ({ kind: "output", sub, prompt, code, accept: [answer], explain });
