import type { Metadata } from "next";
import Link from "next/link";
import { TxtInline } from "@/components/sc1005/Text";
import { PARTS, TOPICS } from "@/lib/leetcode/topics";

export const metadata: Metadata = { title: "Topics · LeetCode Patterns" };

export default function LeetcodeTopics() {
  return (
    <div className="page">
      <h1>Topics</h1>
      <p className="lead">
        Work through them in order the first time: later topics reuse earlier ones (Dijkstra needs heaps, DP needs recursion, Fenwick trees need prefix sums). Each section ends with a problem ladder — do
        the mediums first, then the hards.
      </p>
      {PARTS.map((p) => {
        const topics = TOPICS.filter((t) => t.part === p.part);
        if (!topics.length) return null;
        return (
          <section key={p.part} style={{ marginBottom: 28 }}>
            <h2>
              Part {p.part} · {p.name} <span className="small muted">· {p.note}</span>
            </h2>
            <div className="grid cols-3">
              {topics.map((t) => {
                const visuals = t.sections.reduce((a, s) => a + (s.visuals?.length ?? 0), 0);
                const problems = t.sections.reduce((a, s) => a + s.problems.length, 0);
                return (
                  <Link key={t.id} href={`/leetcode/learn/${t.id}`} className="card" style={{ color: "inherit", borderTop: `4px solid ${t.color}` }}>
                    <div className="small muted" style={{ marginBottom: 4 }}>
                      {t.sections.length} sections · {visuals} visual{visuals === 1 ? "" : "s"} · {problems} problems
                    </div>
                    <h2>{t.name}</h2>
                    <p className="small muted" style={{ marginTop: 0 }}>
                      {t.blurb}
                    </p>
                    <ol className="small" style={{ paddingLeft: 18, margin: 0 }}>
                      {t.sections.map((s) => (
                        <li key={s.title}>
                          <TxtInline text={s.title} />
                        </li>
                      ))}
                    </ol>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
