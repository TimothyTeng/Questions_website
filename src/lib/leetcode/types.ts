// LeetCode patterns section: topics → sections, each with an interactive step-through visual,
// a Python template, recognition signals and a ladder of classic medium/hard problems.
//
// Text fields use the SC1005 markup (components/sc1005/Text): `inline code`, $math$, **bold**,
// "- " bullets, ```fenced code```, one paragraph per line.

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface Problem {
  /** LeetCode problem number. */
  n: number;
  name: string;
  diff: Difficulty;
  /** The one idea that cracks it (markup). */
  insight: string;
  /** Only when the leetcode.com slug isn't derivable from the name. */
  slug?: string;
}

export interface CodeSample {
  title: string;
  /** Python 3. */
  code: string;
}

export interface Section {
  title: string;
  /** Why the technique works, in plain words (markup). */
  intuition: string;
  /** Ids of interactive visuals from components/leetcode/viz/registry. */
  visuals?: string[];
  /** "You should think of this when…" signals in the problem statement. */
  recognize: string[];
  keyIdeas: string[];
  templates?: CodeSample[];
  /** e.g. "Time $O(n)$ · Space $O(1)$". */
  complexity?: string;
  problems: Problem[];
  pitfalls?: string[];
}

export interface Topic {
  id: string;
  name: string;
  part: 1 | 2 | 3 | 4 | 5;
  /** A CSS colour (var(--t-…)). */
  color: string;
  blurb: string;
  bigPicture: string;
  sections: Section[];
}

/** One clue → technique line in the pattern finder. */
export interface PatternClue {
  clue: string;
  technique: string;
  topic: string;
  examples?: number[];
}
