"use client";

import Link from "next/link";
import { MdInline } from "@/components/sc1001/Md";
import { CONTENT } from "@/data/sc1008";
import { resetCards, resetProgress, topicStats, useProgress } from "@/lib/sc1008/store";
import { PARTS, TOPICS } from "@/lib/sc1008/topics";

export function Overview({ counts }: { counts: { questions: number; problems: number; official: number; cards: number } }) {
  const progress = useProgress();
  const stats = TOPICS.map((t) => ({ t, s: topicStats(progress, t.id) }));
  const next = stats.find(({ s }) => s.stepsDone < s.steps);
  const started = Object.keys(progress).length > 0;
  return (
    <>
      <div className="grid" style={{ marginBottom: 28, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        <Link href={next ? `/sc1008/learn/${next.t.id}` : "/sc1008/learn"} className="card" style={{ color: "inherit" }}>
          <h2>📘 Learn</h2>
          <p className="muted small">12 topics in short steps. Each step explains one idea, gives you a program to run and change, then asks you to write code that is checked straight away.</p>
          <strong style={{ color: "var(--accent)" }}>{!next ? "Review the lessons →" : started ? `Continue: ${next.t.name} →` : "Start with Basic C →"}</strong>
        </Link>
        <Link href="/sc1008/test" className="card" style={{ color: "inherit" }}>
          <h2>✍️ Test</h2>
          <p className="muted small">
            {counts.questions} concept questions, {counts.problems} coding questions ({counts.official} are NTU&apos;s own samples) and {counts.cards} flashcards.
          </p>
          <strong style={{ color: "var(--accent)" }}>Test yourself →</strong>
        </Link>
      </div>
      <h2>What you need to know</h2>
      {PARTS.map((p) => (
        <section key={p.lang} style={{ marginBottom: 24 }}>
          <h3>
            {p.name} <span className="small muted">· {p.note}</span>
          </h3>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
            {stats
              .filter(({ t }) => t.lang === p.lang)
              .map(({ t, s }) => (
                <article key={t.id} className="card" style={{ borderTop: `4px solid ${t.color}` }}>
                  <div className="small muted">
                    Topic {t.n}
                    {t.week ? ` · Week ${t.week}` : ""}
                  </div>
                  <h3>
                    <Link href={`/sc1008/learn/${t.id}`}>{t.name}</Link>
                  </h3>
                  <ul className="small know">
                    {CONTENT[t.id].know.map((k) => (
                      <li key={k}>
                        <MdInline text={k} />
                      </li>
                    ))}
                  </ul>
                  <p className="small muted" style={{ margin: "12px 0 0" }}>
                    Steps {s.stepsDone}/{s.steps} · Quiz {s.right}/{s.questions} · Coding {s.solved}/{s.problems}
                  </p>
                </article>
              ))}
          </div>
        </section>
      ))}
      {started && (
        <button
          className="btn sm"
          onClick={() => {
            if (confirm("Clear all your SC1008 progress, including flashcards? Your saved code is kept.")) {
              resetProgress();
              resetCards();
            }
          }}
        >
          Reset SC1008 progress
        </button>
      )}
    </>
  );
}
