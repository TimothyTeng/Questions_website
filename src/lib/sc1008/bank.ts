// Assembles the SC1008 lessons, questions, cards and coding problems from src/data/sc1008.
import { CONTENT } from "@/data/sc1008";
import { TOPICS } from "./topics";
import type { Card, Problem, Question, TopicId } from "./types";

export const QUESTIONS: Question[] = TOPICS.flatMap((t) => CONTENT[t.id].questions.map((q, i) => ({ ...q, id: `${t.id}-q${i + 1}`, topic: t.id, lang: t.lang })));
export const CARDS: Card[] = TOPICS.flatMap((t) => CONTENT[t.id].cards.map((c, i) => ({ ...c, id: `${t.id}-c${i + 1}`, topic: t.id })));
export const PROBLEMS: Problem[] = TOPICS.flatMap((t) => CONTENT[t.id].problems.map((p) => ({ ...p, topic: t.id, lang: t.lang })));
export const problemBySlug = (slug: string) => PROBLEMS.find((p) => p.slug === slug);

/** Progress ids. Lesson steps, questions and coding problems share one store. */
export const stepId = (topic: TopicId, i: number) => `${topic}-s${i + 1}`;
export const problemId = (slug: string) => `code:${slug}`;
