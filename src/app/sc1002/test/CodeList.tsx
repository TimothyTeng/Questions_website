"use client";

import Link from "next/link";
import { useState } from "react";
import { TopicPicker } from "@/components/sc1002/TopicPicker";
import { PROBLEMS } from "@/data/sc1002";
import { coding } from "@/lib/sc1002/store";
import { topicById } from "@/lib/sc1002/topics";
import type { TopicId } from "@/lib/sc1002/types";
import { useViewContext } from "@/lib/sync/view";

export function CodeList({ initialTopic }: { initialTopic?: TopicId }) {
  const progress = coding.useProgress();
  const [topics, setTopics] = useState<TopicId[]>(initialTopic ? [initialTopic] : []);
  useViewContext({ mode: "code-list", topics });
  const shown = PROBLEMS.filter((p) => !topics.length || topics.includes(p.topic));
  const solved = PROBLEMS.filter((p) => (progress[p.slug]?.correct ?? 0) > 0).length;
  return (
    <div className="card">
      <p style={{ marginTop: 0 }}>
        Write Python that reads the input and prints the answer. Each question is marked by hidden tests. You have solved {solved} of {PROBLEMS.length}.
      </p>
      <TopicPicker value={topics} onChange={setTopics} />
      <div className="table-wrap">
        <table className="plist">
          <thead>
            <tr>
              <th>Question</th>
              <th>Difficulty</th>
              <th>Topic</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => {
              const s = progress[p.slug];
              return (
                <tr key={p.slug}>
                  <td>
                    <Link href={`/sc1002/test/code/${p.slug}`}>{p.title}</Link>
                  </td>
                  <td>
                    <span className={`badge diff-${p.difficulty}`}>{p.difficulty === "easy" ? "Easy" : "Medium"}</span>
                  </td>
                  <td className="small muted">{topicById(p.topic).name}</td>
                  <td className="small">{!s ? <span className="muted">Not tried</span> : s.correct > 0 ? "✓ Solved" : "Tried"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
