"use client";

import Link from "next/link";
import { PyBlock } from "@/components/leetcode/Code";
import { ProblemTable } from "@/components/leetcode/ProblemTable";
import { LcVisuals } from "@/components/leetcode/viz/registry";
import { Txt, TxtInline } from "@/components/sc1005/Text";
import { useFlag } from "@/lib/progress";
import { PARTS, TOPICS } from "@/lib/leetcode/topics";
import type { Section } from "@/lib/leetcode/types";

export function TopicView({ id }: { id: string }) {
  const idx = TOPICS.findIndex((t) => t.id === id);
  const topic = TOPICS[idx];
  const next = TOPICS[idx + 1];
  const prev = TOPICS[idx - 1];
  const part = PARTS.find((p) => p.part === topic.part)!;
  return (
    <div className="page learn-layout">
      <aside className="toc card" style={{ padding: 10 }}>
        <div className="small muted" style={{ padding: "4px 10px" }}>
          Part {part.part} · {part.name}
        </div>
        <a href="#big-picture">Big picture</a>
        {topic.sections.map((s, i) => (
          <a key={i} href={`#s${i + 1}`}>
            {i + 1}. <TxtInline text={s.title} />
          </a>
        ))}
        <div style={{ padding: 10 }}>
          <Link className="btn" href="/leetcode/patterns" style={{ width: "100%", justifyContent: "center" }}>
            Pattern finder
          </Link>
        </div>
      </aside>

      <main className="stack">
        <div>
          <div className="row small muted">
            <Link href="/leetcode/learn">Topics</Link> / {topic.name}
          </div>
          <h1 style={{ color: topic.color }}>{topic.name}</h1>
          <p className="lead" style={{ marginBottom: 0 }}>
            {topic.blurb}
          </p>
        </div>
        <section id="big-picture" className="card" style={{ borderTop: `4px solid ${topic.color}` }}>
          <h2>Big picture</h2>
          <Txt text={topic.bigPicture} />
        </section>

        {topic.sections.map((s, i) => (
          <SectionCard key={i} s={s} n={i + 1} topicId={topic.id} />
        ))}

        <div className="row">
          {prev && (
            <Link className="btn" href={`/leetcode/learn/${prev.id}`}>
              ← {prev.name}
            </Link>
          )}
          <span className="spacer" />
          {next && (
            <Link className="btn primary" href={`/leetcode/learn/${next.id}`}>
              Next: {next.name} →
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}

function SectionCard({ s, n, topicId }: { s: Section; n: number; topicId: string }) {
  const [done, setDone] = useFlag(`lc:${topicId}:s${n}`);
  return (
    <section id={`s${n}`} className="card">
      <div className="row">
        <h2 style={{ margin: 0 }}>
          {n}. <TxtInline text={s.title} />
        </h2>
        <span className="spacer" />
        <label className="small muted row" style={{ gap: 6, cursor: "pointer" }}>
          <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} /> Got it
        </label>
      </div>

      <div className="callout intuition">
        <div className="callout-title">Intuition</div>
        <Txt text={s.intuition} />
      </div>

      <LcVisuals ids={s.visuals} />

      <div className="callout lc-signals">
        <div className="callout-title">Spot it when…</div>
        <ul className="rich md" style={{ paddingLeft: 20, margin: 0 }}>
          {s.recognize.map((r, i) => (
            <li key={i}>
              <TxtInline text={r} />
            </li>
          ))}
        </ul>
      </div>

      <h3>Key ideas</h3>
      <ul className="rich md" style={{ paddingLeft: 20 }}>
        {s.keyIdeas.map((k, i) => (
          <li key={i} style={{ marginBottom: 4 }}>
            <TxtInline text={k} />
          </li>
        ))}
      </ul>

      {s.templates && s.templates.length > 0 && (
        <>
          <h3>Templates</h3>
          {s.templates.map((c, i) => (
            <PyBlock key={i} code={c.code} title={c.title} />
          ))}
        </>
      )}
      {s.complexity && (
        <div className="lc-complexity">
          <TxtInline text={s.complexity} />
        </div>
      )}

      {s.problems.length > 0 && (
        <>
          <h3>Problem ladder</h3>
          <ProblemTable problems={s.problems} />
        </>
      )}

      {s.pitfalls && s.pitfalls.length > 0 && (
        <div className="callout pitfall">
          <div className="callout-title">Traps</div>
          <ul className="rich md" style={{ paddingLeft: 20, margin: 0 }}>
            {s.pitfalls.map((p, i) => (
              <li key={i}>
                <TxtInline text={p} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
