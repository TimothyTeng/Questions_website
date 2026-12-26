"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Md, MdInline } from "@/components/sc1001/Md";
import { CodeCell } from "@/components/sc1002/CodeCell";
import { SourceLinks } from "@/components/sc1002/Sources";
import { dataFor } from "@/data/sc1002";
import { preloadPython } from "@/lib/sc1001/python";
import { TOPICS, topicById } from "@/lib/sc1002/topics";
import type { TopicId } from "@/lib/sc1002/types";
import { useViewContext } from "@/lib/sync/view";

export function Lesson({ topic }: { topic: TopicId }) {
  const t = topicById(topic);
  const d = dataFor(topic);
  const prev = TOPICS[t.n - 2];
  const next = TOPICS[t.n];
  useViewContext({ mode: "learn", topic });

  useEffect(() => {
    preloadPython().catch(() => {});
  }, []);

  return (
    <div className="page">
      <p className="small" style={{ margin: "0 0 6px" }}>
        <Link href="/sc1002/learn">← All topics</Link>
      </p>
      <h1>
        {t.n}. {t.name}
      </h1>
      <p className="lead">{d.big}</p>
      <div className="learn-layout">
        <nav className="toc" aria-label="Sections">
          {d.sections.map((s, i) => (
            <a key={s.title} href={`#s${i + 1}`}>
              {s.title}
            </a>
          ))}
        </nav>
        <div className="stack">
          {d.sections.map((s, i) => (
            <section key={s.title} id={`s${i + 1}`} className="card">
              <h2>{s.title}</h2>
              {s.intro && <Md text={s.intro} className="muted" />}
              {s.points.map((p) => (
                <div key={p.term ?? p.text} className="point">
                  {p.term && <strong>{p.term}. </strong>}
                  <MdInline text={p.text} />
                  {p.eg && (
                    <div className="eg">
                      Example: <MdInline text={p.eg} />
                    </div>
                  )}
                </div>
              ))}
              {s.table && (
                <div className="table-wrap">
                  <table className="notes-table">
                    <thead>
                      <tr>
                        {s.table[0].map((h, k) => (
                          <th key={k}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {s.table.slice(1).map((r) => (
                        <tr key={r[0]}>
                          {r.map((c, k) => (
                            <td key={k}>{c}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {s.cells?.map((c) => <CodeCell key={c.id} cell={c} />)}
              {s.sources && <SourceLinks ids={s.sources} />}
            </section>
          ))}
          <div className="card row">
            <strong>Test this topic</strong>
            <Link className="btn sm" href={`/sc1002/test?mode=quiz&topic=${topic}`}>
              Quiz
            </Link>
            <Link className="btn sm" href={`/sc1002/test?mode=code&topic=${topic}`}>
              Coding
            </Link>
            <Link className="btn sm" href={`/sc1002/test?mode=cards&topic=${topic}`}>
              Flashcards
            </Link>
          </div>
          <div className="row">
            {prev && (
              <Link className="btn" href={`/sc1002/learn/${prev.id}`}>
                ← {prev.name}
              </Link>
            )}
            <span className="spacer" />
            {next && (
              <Link className="btn" href={`/sc1002/learn/${next.id}`}>
                {next.name} →
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
