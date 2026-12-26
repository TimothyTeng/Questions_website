"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PROBLEMS, problemId } from "@/lib/sc1008/bank";
import { useProgress } from "@/lib/sc1008/store";
import { TOPICS, topicById } from "@/lib/sc1008/topics";
import type { TopicId } from "@/lib/sc1008/types";

type Filter = "all" | "official" | "todo";

export function ProblemList() {
  const progress = useProgress();
  const asked = useSearchParams().get("topic");
  const [picked, setTopic] = useState<TopicId | "all" | null>(null);
  const topic = picked ?? TOPICS.find((t) => t.id === asked)?.id ?? "all";
  const [filter, setFilter] = useState<Filter>("all");
  const solved = (slug: string) => !!progress[problemId(slug)]?.correct;
  const shown = PROBLEMS.filter((p) => (topic === "all" || p.topic === topic) && (filter === "all" || (filter === "official" ? !!p.official : !solved(p.slug))));
  return (
    <div className="page">
      <div className="small muted">
        <Link href="/sc1008/test">Test</Link> / Coding questions
      </div>
      <h1>Coding questions</h1>
      <p className="lead">
        Complete the missing function or class, then check it against test cases. {PROBLEMS.filter((p) => solved(p.slug)).length}/{PROBLEMS.length} solved.
      </p>
      <div className="card">
        <div className="row" style={{ marginBottom: 10 }}>
          <select value={topic} onChange={(e) => setTopic(e.target.value as TopicId | "all")} aria-label="Topic">
            <option value="all">All topics</option>
            {TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.n}. {t.name}
              </option>
            ))}
          </select>
          {(
            [
              ["all", "All"],
              ["official", "NTU sample questions"],
              ["todo", "Not solved yet"],
            ] as [Filter, string][]
          ).map(([k, label]) => (
            <button key={k} className={`chip ${filter === k ? "on" : ""}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {label}
            </button>
          ))}
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="plist">
            <thead>
              <tr>
                <th>Question</th>
                <th>Topic</th>
                <th>Language</th>
                <th>Difficulty</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.slug}>
                  <td>
                    <Link href={`/sc1008/test/code/${p.slug}`}>{p.title}</Link> {p.official && <span className="badge">NTU sample</span>}
                  </td>
                  <td className="small muted">{topicById(p.topic).name}</td>
                  <td className="small">{p.lang === "c" ? "C" : "C++"}</td>
                  <td>
                    <span className={`badge diff-${p.difficulty}`}>{p.difficulty === "easy" ? "Easy" : "Medium"}</span>
                  </td>
                  <td className="small">{solved(p.slug) ? <span style={{ color: "var(--good)" }}>✓ Solved</span> : progress[problemId(p.slug)] ? "Tried" : <span className="muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length === 0 && <p className="muted small">No questions match these filters.</p>}
      </div>
    </div>
  );
}
