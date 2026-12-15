"use client";

import Link from "next/link";
import { useState } from "react";
import { VERILOG_PROBLEMS } from "@/data/sc1005/code";
import { useProblemStats } from "@/lib/sc1005/codeStore";
import { TOPICS } from "@/lib/sc1005/topics";

type Status = "all" | "todo" | "partial" | "solved";
const DIFF = { easy: "Easy", medium: "Medium", hard: "Hard" };

export function ProblemList() {
  const stats = useProblemStats();
  const [status, setStatus] = useState<Status>("all");
  const statusOf = (slug: string): Exclude<Status, "all"> => {
    const s = stats[slug];
    return !s ? "todo" : s.best === s.total ? "solved" : "partial";
  };
  const solved = VERILOG_PROBLEMS.filter((p) => statusOf(p.slug) === "solved").length;
  const groups = TOPICS.map((t) => ({ t, ps: VERILOG_PROBLEMS.filter((p) => p.topic === t.id && (status === "all" || statusOf(p.slug) === status)) })).filter((g) => g.ps.length);

  return (
    <div className="page">
      <h1>Verilog coding</h1>
      <p className="lead">
        Write the module in a code editor, compile it, and run it against hidden testbenches, like the structured Verilog questions in the finals (counters, FSMs, circuits built from given modules,
        finding the bugs in a module). Your design is simulated in the browser; every output is compared with the model answer&apos;s after every input change and clock edge. {solved}/{VERILOG_PROBLEMS.length} fully
        solved.
      </p>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="row" style={{ marginBottom: 6 }}>
          {(["all", "todo", "partial", "solved"] as const).map((s) => (
            <button key={s} className={`chip ${status === s ? "on" : ""}`} onClick={() => setStatus(s)}>
              {s === "all" ? "All" : s === "todo" ? "Not tried" : s === "partial" ? "Partial" : "Solved"}
            </button>
          ))}
        </div>
        {groups.map(({ t, ps }) => (
          <div key={t.id} style={{ marginTop: 14 }}>
            <h3 style={{ margin: "0 0 4px" }}>
              <span className="dot" style={{ background: t.color }} /> Ch {t.ch} · {t.name}
            </h3>
            <table className="plist">
              <tbody>
                {ps.map((p) => {
                  const s = stats[p.slug];
                  return (
                    <tr key={p.slug}>
                      <td>
                        <Link href={`/sc1005/code/${p.slug}`}>{p.title}</Link>
                        <div className="small muted">{p.source}</div>
                      </td>
                      <td style={{ width: 90 }}>
                        <span className={`badge diff-${p.difficulty}`}>{DIFF[p.difficulty]}</span>
                      </td>
                      <td className="small" style={{ width: 110 }}>
                        {s ? `${s.best} / ${s.total}${s.best === s.total ? " ✓" : ""}` : <span className="muted">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
        {groups.length === 0 && <p className="muted small">No problems match this filter.</p>}
      </div>
    </div>
  );
}
