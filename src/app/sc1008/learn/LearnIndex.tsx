"use client";

import Link from "next/link";
import { CONTENT } from "@/data/sc1008";
import { stepId } from "@/lib/sc1008/bank";
import { topicStats, useProgress } from "@/lib/sc1008/store";
import { PARTS, TOPICS } from "@/lib/sc1008/topics";

export function LearnIndex() {
  const progress = useProgress();
  const next = TOPICS.find((t) => topicStats(progress, t.id).stepsDone < CONTENT[t.id].steps.length);
  return (
    <div className="page">
      <h1>Learn</h1>
      <p className="lead">Work through the steps in order. Run the examples, change them, then write your own code. A step is ticked when your code passes its tests.</p>
      {PARTS.map((p) => (
        <section key={p.lang} style={{ marginBottom: 28 }}>
          <h2>
            {p.name} <span className="small muted">· {p.note}</span>
          </h2>
          <div className="grid cols-3">
            {TOPICS.filter((t) => t.lang === p.lang).map((t) => {
              const s = topicStats(progress, t.id);
              return (
                <Link key={t.id} href={`/sc1008/learn/${t.id}`} className="card" style={{ color: "inherit", borderTop: `4px solid ${t.color}` }}>
                  <div className="row small muted" style={{ marginBottom: 4 }}>
                    Topic {t.n}
                    {t.week ? ` · Week ${t.week}` : ""}
                    <span className="spacer" />
                    {next?.id === t.id && <span className="badge">Next</span>}
                  </div>
                  <h2>{t.name}</h2>
                  <p className="small muted" style={{ marginTop: 0 }}>
                    {t.blurb}
                  </p>
                  <ol className="small" style={{ paddingLeft: 18, margin: "0 0 12px" }}>
                    {CONTENT[t.id].steps.map((x, i) => (
                      <li key={x.title}>
                        {x.title} {progress[stepId(t.id, i)]?.correct ? <span style={{ color: "var(--good)" }}>✓</span> : null}
                      </li>
                    ))}
                  </ol>
                  <div className="bar">
                    <div style={{ width: `${(100 * s.stepsDone) / s.steps}%`, background: t.color }} />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
