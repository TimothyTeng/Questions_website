"use client";

import { useMemo, useState } from "react";
import { ProblemTable } from "@/components/leetcode/ProblemTable";
import { useFlagCount } from "@/lib/progress";
import { TOPICS, allProblems } from "@/lib/leetcode/topics";
import type { Difficulty } from "@/lib/leetcode/types";

const DIFFS: Difficulty[] = ["Easy", "Medium", "Hard"];

function isSolved(n: number): boolean {
  try {
    return localStorage.getItem(`la-ca2-flag:lc:solved:${n}`) === "1";
  } catch {
    return false;
  }
}

export function ProblemList() {
  const all = useMemo(() => allProblems(), []);
  const [q, setQ] = useState("");
  const [diffs, setDiffs] = useState<Difficulty[]>(["Medium", "Hard"]);
  const [topic, setTopic] = useState("");
  const [hideSolved, setHideSolved] = useState(false);
  const keys = useMemo(() => all.map((p) => `lc:solved:${p.n}`), [all]);
  const solvedCount = useFlagCount(keys); // also re-renders the list when a box is ticked

  const needle = q.trim().toLowerCase();
  const rows = all.filter(
    (p) =>
      diffs.includes(p.diff) &&
      (!topic || p.topics.some((t) => t.id === topic)) &&
      (!needle || `${p.n} ${p.name} ${p.insight}`.toLowerCase().includes(needle)) &&
      (!hideSolved || !isSolved(p.n)),
  );

  return (
    <div className="page">
      <h1>Problem list</h1>
      <p className="lead">
        {all.length} problems from every topic, each with the one idea that cracks it. {solvedCount} solved so far. Try a problem before reading its insight; links open on leetcode.com.
      </p>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="row" style={{ gap: 10 }}>
          <input type="search" placeholder="Search by number, name or idea…" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1, minWidth: 200 }} aria-label="Search problems" />
          <div className="row" style={{ gap: 6 }}>
            {DIFFS.map((d) => (
              <button key={d} className={`chip ${diffs.includes(d) ? "on" : ""}`} onClick={() => setDiffs(diffs.includes(d) ? diffs.filter((x) => x !== d) : [...diffs, d])}>
                {d}
              </button>
            ))}
          </div>
          <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Filter by topic">
            <option value="">All topics</option>
            {TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <label className="small row" style={{ gap: 6, cursor: "pointer" }}>
            <input type="checkbox" checked={hideSolved} onChange={(e) => setHideSolved(e.target.checked)} /> Hide solved
          </label>
        </div>
        <div className="small muted" style={{ marginTop: 8 }}>
          Showing {rows.length}
        </div>
      </div>
      <div className="card">
        <ProblemTable problems={rows} showTopics />
      </div>
    </div>
  );
}
