"use client";

import Link from "next/link";
import { TxtInline } from "@/components/sc1005/Text";
import { useFlag } from "@/lib/progress";
import { problemUrl } from "@/lib/leetcode/topics";
import type { Problem } from "@/lib/leetcode/types";

type Row = Problem & { topics?: { id: string; name: string }[] };

export function ProblemTable({ problems, showTopics = false }: { problems: Row[]; showTopics?: boolean }) {
  return (
    <div className="lc-table-wrap">
      <table className="lc-table">
        <thead>
          <tr>
            <th style={{ width: 36 }}>✓</th>
            <th style={{ width: 54 }}>#</th>
            <th>Problem</th>
            <th style={{ width: 80 }}>Level</th>
            <th>Key insight</th>
            {showTopics && <th>Pattern</th>}
          </tr>
        </thead>
        <tbody>
          {problems.map((p) => (
            <ProblemRow key={p.n} p={p} showTopics={showTopics} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Solved state for a problem, shared by every table that lists it. */
export const useSolved = (n: number) => useFlag(`lc:solved:${n}`);

function ProblemRow({ p, showTopics }: { p: Row; showTopics: boolean }) {
  const [solved, setSolved] = useSolved(p.n);
  return (
    <tr className={solved ? "solved" : ""}>
      <td>
        <input type="checkbox" checked={solved} onChange={(e) => setSolved(e.target.checked)} aria-label={`Mark ${p.name} solved`} />
      </td>
      <td className="num">{p.n}</td>
      <td>
        <a href={problemUrl(p)} target="_blank" rel="noreferrer">
          {p.name}
        </a>
      </td>
      <td>
        <span className={`lc-diff ${p.diff}`}>{p.diff}</span>
      </td>
      <td>
        <TxtInline text={p.insight} />
      </td>
      {showTopics && (
        <td className="small">
          {p.topics?.map((t, i) => (
            <span key={t.id}>
              {i > 0 && ", "}
              <Link href={`/leetcode/learn/${t.id}`}>{t.name}</Link>
            </span>
          ))}
        </td>
      )}
    </tr>
  );
}
