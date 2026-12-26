"use client";

import Link from "next/link";
import { CARDS, PROBLEMS, problemId, QUESTIONS } from "@/lib/sc1008/bank";
import { topicStats, useCardProgress, useProgress } from "@/lib/sc1008/store";
import { TOPICS } from "@/lib/sc1008/topics";

export function TestHub() {
  const progress = useProgress();
  const cards = useCardProgress();
  const right = QUESTIONS.filter((q) => progress[q.id]?.last).length;
  const solved = PROBLEMS.filter((p) => progress[problemId(p.slug)]?.correct).length;
  const known = CARDS.filter((c) => cards[c.id]?.last).length;
  const rows = TOPICS.map((t) => ({ t, s: topicStats(progress, t.id) }));
  // Weakest first, among topics with enough answers to judge.
  const weak = rows
    .filter(({ s }) => s.tried >= 3 && s.right / s.tried < 0.8)
    .sort((a, b) => a.s.right / a.s.tried - b.s.right / b.s.tried)
    .slice(0, 3);

  return (
    <div className="page">
      <h1>Test</h1>
      <p className="lead">Check the concepts, write whole functions against test cases, or drill the terms.</p>
      <div className="grid cols-3" style={{ marginBottom: 28 }}>
        <Link href="/sc1008/test/quiz" className="card" style={{ color: "inherit" }}>
          <h2>🧠 Concept quiz</h2>
          <p className="muted small">Predict exact output, spot code that does not compile, and pick the right explanation. Run any snippet afterwards.</p>
          <strong>
            {right}/{QUESTIONS.length} right
          </strong>
        </Link>
        <Link href="/sc1008/test/code" className="card" style={{ color: "inherit" }}>
          <h2>⌨️ Coding questions</h2>
          <p className="muted small">Complete functions and classes in NTU&apos;s format, including its {PROBLEMS.filter((p) => p.official).length} published sample questions.</p>
          <strong>
            {solved}/{PROBLEMS.length} solved
          </strong>
        </Link>
        <Link href="/sc1008/test/flashcards" className="card" style={{ color: "inherit" }}>
          <h2>🗂️ Flashcards</h2>
          <p className="muted small">Terms, syntax and short patterns. The cards you miss come back until you know them.</p>
          <strong>
            {known}/{CARDS.length} known
          </strong>
        </Link>
      </div>
      {weak.length > 0 && (
        <section className="card" style={{ marginBottom: 28 }}>
          <h2>Worth another look</h2>
          {weak.map(({ t, s }) => (
            <div key={t.id} className="row" style={{ padding: "6px 0" }}>
              <span className="dot" style={{ background: t.color }} />
              <strong>{t.name}</strong>
              <span className="small muted">
                {s.right} of {s.tried} right
              </span>
              <span className="spacer" />
              <Link href={`/sc1008/learn/${t.id}`}>Review</Link>
              <Link href={`/sc1008/test/quiz?topic=${t.id}`}>Quiz again</Link>
            </div>
          ))}
        </section>
      )}
      <section className="card">
        <h2>By topic</h2>
        <div style={{ overflowX: "auto" }}>
          <table className="plist">
            <thead>
              <tr>
                <th>Topic</th>
                <th>Quiz right</th>
                <th>Coding solved</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ t, s }) => (
                <tr key={t.id}>
                  <td>
                    <span className="dot" style={{ background: t.color, marginRight: 8 }} />
                    {t.n}. {t.name}
                  </td>
                  <td>
                    <Link href={`/sc1008/test/quiz?topic=${t.id}`}>
                      {s.right}/{s.questions}
                    </Link>
                  </td>
                  <td>
                    <Link href={`/sc1008/test/code?topic=${t.id}`}>
                      {s.solved}/{s.problems}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
