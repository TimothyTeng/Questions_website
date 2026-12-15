"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TxtInline } from "@/components/sc1005/Text";
import { CLUE_GROUPS, SOLVING_LOOP } from "@/data/leetcode/patterns";
import { allProblems, problemUrl, topicById } from "@/lib/leetcode/topics";

export function PatternFinder() {
  const [q, setQ] = useState("");
  const byNum = useMemo(() => new Map(allProblems().map((p) => [p.n, p])), []);
  const needle = q.trim().toLowerCase();
  const groups = CLUE_GROUPS.map((g) => ({
    ...g,
    clues: g.clues.filter((c) => {
      if (!needle) return true;
      const t = topicById(c.topic);
      const hay = [c.clue, c.technique, t?.name ?? "", ...(c.examples ?? []).map((n) => `${n} ${byNum.get(n)?.name ?? ""}`)].join(" ").toLowerCase();
      return hay.includes(needle);
    }),
  })).filter((g) => g.clues.length);

  return (
    <div className="page">
      <h1>Pattern finder</h1>
      <p className="lead">
        Most of the work on an unseen medium/hard is recognising which family it belongs to. Scan for the clue, then open the topic for the template and a visual.
      </p>

      <section className="card" style={{ marginBottom: 24 }}>
        <h2>The loop for any unseen problem</h2>
        <ol className="steps">
          {SOLVING_LOOP.map((s) => (
            <li key={s.step}>
              <strong>{s.step}.</strong> <TxtInline text={s.detail} />
            </li>
          ))}
        </ol>
      </section>

      <div className="row" style={{ marginBottom: 12 }}>
        <input type="search" placeholder="Search clues, techniques or problem numbers…" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1, maxWidth: 480 }} aria-label="Search clues" />
        {needle && <span className="small muted">{groups.reduce((a, g) => a + g.clues.length, 0)} matches</span>}
      </div>

      {groups.map((g) => (
        <section key={g.name} className="card" style={{ marginBottom: 16 }}>
          <h2 style={{ marginBottom: 4 }}>{g.name}</h2>
          <div className="lc-clue small muted" style={{ borderTop: 0, paddingBottom: 0, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", fontSize: "0.72rem" }}>
            <span>If you see…</span>
            <span>Reach for…</span>
          </div>
          {g.clues.map((c, i) => {
            const t = topicById(c.topic);
            return (
              <div key={i} className="lc-clue">
                <div>
                  <TxtInline text={c.clue} />
                  {c.examples && c.examples.length > 0 && (
                    <div className="small muted" style={{ marginTop: 2 }}>
                      e.g.{" "}
                      {c.examples.map((n, k) => {
                        const p = byNum.get(n);
                        return (
                          <span key={n}>
                            {k > 0 && ", "}
                            <a href={p ? problemUrl(p) : `https://leetcode.com/problemset/?search=${n}`} target="_blank" rel="noreferrer" title={p?.name}>
                              {n}
                              {p ? ` ${p.name}` : ""}
                            </a>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div>
                  <strong>
                    <TxtInline text={c.technique} />
                  </strong>
                  {t && (
                    <div className="small">
                      <Link href={`/leetcode/learn/${t.id}`}>→ {t.name}</Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      ))}
      {!groups.length && <p className="muted">No clue matches “{q}”.</p>}
    </div>
  );
}
