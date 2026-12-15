"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useFlagCount } from "@/lib/progress";
import { PARTS, TOPICS, allProblems } from "@/lib/leetcode/topics";
import type { Difficulty } from "@/lib/leetcode/types";

const DIFFS: Difficulty[] = ["Easy", "Medium", "Hard"];

export function LcDashboard() {
  const problems = useMemo(() => allProblems(), []);
  return (
    <section className="stack">
      <h2>Your progress</h2>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        {DIFFS.map((d) => (
          <DiffTile key={d} diff={d} nums={problems.filter((p) => p.diff === d).map((p) => p.n)} />
        ))}
      </div>
      {PARTS.map((p) => {
        const topics = TOPICS.filter((t) => t.part === p.part);
        if (!topics.length) return null;
        return (
          <div key={p.part}>
            <h3 style={{ marginBottom: 6 }}>
              Part {p.part} · {p.name}
            </h3>
            <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
              {topics.map((t) => (
                <TopicTile key={t.id} id={t.id} name={t.name} color={t.color} sections={t.sections.length} problems={t.sections.flatMap((s) => s.problems.map((q) => q.n))} />
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function DiffTile({ diff, nums }: { diff: Difficulty; nums: number[] }) {
  const keys = useMemo(() => nums.map((n) => `lc:solved:${n}`), [nums]);
  const done = useFlagCount(keys);
  return (
    <div className="card">
      <span className={`lc-diff ${diff}`}>{diff}</span>
      <div style={{ fontSize: "1.6rem", fontWeight: 700, marginTop: 6 }}>
        {done} <span className="muted small">/ {nums.length} solved</span>
      </div>
      <div className="bar">
        <div style={{ width: `${nums.length ? (100 * done) / nums.length : 0}%` }} />
      </div>
    </div>
  );
}

function TopicTile({ id, name, color, sections, problems }: { id: string; name: string; color: string; sections: number; problems: number[] }) {
  const secKeys = useMemo(() => Array.from({ length: sections }, (_, i) => `lc:${id}:s${i + 1}`), [id, sections]);
  const probKeys = useMemo(() => [...new Set(problems)].map((n) => `lc:solved:${n}`), [problems]);
  const got = useFlagCount(secKeys);
  const solved = useFlagCount(probKeys);
  return (
    <Link href={`/leetcode/learn/${id}`} className="card" style={{ color: "inherit", borderLeft: `4px solid ${color}`, padding: "10px 14px" }}>
      <strong>{name}</strong>
      <div className="small muted">
        {got}/{sections} sections understood · {solved}/{probKeys.length} problems
      </div>
    </Link>
  );
}
