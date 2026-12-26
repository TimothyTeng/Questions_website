"use client";

import Link from "next/link";
import { ALL_CARDS, ALL_QUESTIONS, DATA, PROBLEMS } from "@/data/sc1002";
import { cards, coding, exercises, quiz } from "@/lib/sc1002/store";
import { TOPICS } from "@/lib/sc1002/topics";

export function Progress() {
  const q = quiz.useProgress();
  const c = cards.useProgress();
  const e = exercises.useProgress();
  const p = coding.useProgress();

  return (
    <section className="card">
      <div className="row" style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Your progress</h2>
        <span className="spacer" />
        <button
          className="btn sm"
          onClick={() => {
            if (confirm("Reset all SC1002 progress? If you are signed in, it is also cleared from your account. Your edited code is kept.")) [quiz, cards, exercises, coding].forEach((s) => s.resetProgress());
          }}
        >
          Reset
        </button>
      </div>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
        {TOPICS.map((t) => {
          const ids = {
            q: ALL_QUESTIONS.filter((x) => x.topic === t.id).map((x) => x.id),
            c: ALL_CARDS.filter((x) => x.topic === t.id).map((x) => x.id),
            e: DATA.find((d) => d.id === t.id)!.sections.flatMap((s) => (s.cells ?? []).filter((x) => x.expected !== undefined).map((x) => x.id)),
            p: PROBLEMS.filter((x) => x.topic === t.id).map((x) => x.slug),
          };
          const right = ids.q.filter((id) => q[id]?.last).length;
          const known = ids.c.filter((id) => c[id]?.last).length;
          const done = ids.e.filter((id) => (e[id]?.correct ?? 0) > 0).length + ids.p.filter((id) => (p[id]?.correct ?? 0) > 0).length;
          const total = ids.q.length + ids.c.length + ids.e.length + ids.p.length;
          return (
            <Link key={t.id} href={`/sc1002/learn/${t.id}`} style={{ color: "inherit" }}>
              <div className="small">
                {t.n}. {t.name}
              </div>
              <div className="bar" style={{ margin: "4px 0" }}>
                <div style={{ width: `${(100 * (right + known + done)) / total}%`, background: t.color }} />
              </div>
              <div className="small muted">
                Quiz {right}/{ids.q.length} · Cards {known}/{ids.c.length} · Code {done}/{ids.e.length + ids.p.length}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
