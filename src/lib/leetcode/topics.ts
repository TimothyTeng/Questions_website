import { TOPICS as G1 } from "@/data/leetcode/g1-arrays";
import { TOPICS as G2 } from "@/data/leetcode/g2-linear";
import { TOPICS as G3G } from "@/data/leetcode/g3-graphs";
import { TOPICS as G3T } from "@/data/leetcode/g3-trees";
import { TOPICS as G4D } from "@/data/leetcode/g4-dp";
import { TOPICS as G4S } from "@/data/leetcode/g4-search";
import { TOPICS as G5 } from "@/data/leetcode/g5-deep";
import type { Problem, Topic } from "./types";

export const PARTS = [
  { part: 1, name: "Arrays, strings & searching", note: "the patterns behind most mediums" },
  { part: 2, name: "Linear structures", note: "stacks, queues, linked lists, heaps, intervals" },
  { part: 3, name: "Trees & graphs", note: "recursion on structure, traversal, paths, connectivity" },
  { part: 4, name: "Search & optimisation", note: "backtracking, greedy and dynamic programming" },
  { part: 5, name: "Deeper algorithms", note: "the tools that turn hards into mediums" },
] as const;

export const TOPICS: Topic[] = [...G1, ...G2, ...G3T, ...G3G, ...G4S, ...G4D, ...G5];

export const topicById = (id: string) => TOPICS.find((t) => t.id === id);

export function slugOf(p: Problem): string {
  return (
    p.slug ??
    p.name
      .toLowerCase()
      .replace(/'/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
  );
}

export const problemUrl = (p: Problem) => `https://leetcode.com/problems/${slugOf(p)}/`;

/** Every problem across topics, deduplicated by number (first occurrence wins, other topics listed). */
export function allProblems(): (Problem & { topics: { id: string; name: string; section: string }[] })[] {
  const map = new Map<number, Problem & { topics: { id: string; name: string; section: string }[] }>();
  for (const t of TOPICS)
    for (const s of t.sections)
      for (const p of s.problems) {
        const e = map.get(p.n);
        if (e) {
          if (!e.topics.some((x) => x.id === t.id)) e.topics.push({ id: t.id, name: t.name, section: s.title });
        } else map.set(p.n, { ...p, topics: [{ id: t.id, name: t.name, section: s.title }] });
      }
  return [...map.values()].sort((a, b) => a.n - b.n);
}
