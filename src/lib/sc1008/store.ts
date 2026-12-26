"use client";

import { makeProgressStore } from "@/lib/progress";
import type { Progress } from "@/lib/sync/keys";
import { CONTENT } from "@/data/sc1008";
import { PROBLEMS, problemId, QUESTIONS, stepId } from "./bank";
import type { TopicId } from "./types";

// Lesson steps, quiz questions and coding problems (one id space, see bank.ts), and flashcards apart.
export const { recordAnswers, resetProgress, useProgress } = makeProgressStore("sc1008-progress-v1");
const cards = makeProgressStore("sc1008-cards-v1");
export const recordCards = cards.recordAnswers;
export const resetCards = cards.resetProgress;
export const useCardProgress = cards.useProgress;

/** Code drafts stay in this browser. */
export function loadDraft(key: string): string | null {
  try {
    return localStorage.getItem(`sc1008-code:${key}`);
  } catch {
    return null;
  }
}
export function saveDraft(key: string, code: string | null) {
  try {
    if (code === null) localStorage.removeItem(`sc1008-code:${key}`);
    else localStorage.setItem(`sc1008-code:${key}`, code);
  } catch {
    /* storage unavailable */
  }
}

export interface TopicStats {
  steps: number;
  stepsDone: number;
  questions: number;
  tried: number;
  right: number;
  problems: number;
  solved: number;
}

/** Steps and problems stay done once passed; a question counts by its latest answer. */
export function topicStats(p: Progress, topic: TopicId): TopicStats {
  const steps = CONTENT[topic].steps;
  const qs = QUESTIONS.filter((q) => q.topic === topic);
  const probs = PROBLEMS.filter((x) => x.topic === topic);
  return {
    steps: steps.length,
    stepsDone: steps.filter((_, i) => p[stepId(topic, i)]?.correct).length,
    questions: qs.length,
    tried: qs.filter((q) => p[q.id]).length,
    right: qs.filter((q) => p[q.id]?.last).length,
    problems: probs.length,
    solved: probs.filter((x) => p[problemId(x.slug)]?.correct).length,
  };
}
