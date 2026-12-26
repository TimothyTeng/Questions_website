import type { Metadata } from "next";
import Link from "next/link";
import { dataFor } from "@/data/sc1002";
import { TOPICS } from "@/lib/sc1002/topics";

export const metadata: Metadata = { title: "Learn · SC1002 Prep" };

export default function Sc1002LearnIndex() {
  return (
    <div className="page">
      <h1>Learn</h1>
      <p className="lead">Work through the topics in order. Read a section, run its code, change something and predict what will happen before you run it again.</p>
      <div className="grid cols-3">
        {TOPICS.map((t) => {
          const d = dataFor(t.id);
          const cells = d.sections.flatMap((s) => s.cells ?? []);
          const ex = cells.filter((c) => c.expected !== undefined).length;
          return (
            <Link key={t.id} href={`/sc1002/learn/${t.id}`} className="card" style={{ color: "inherit", borderTop: `4px solid ${t.color}` }}>
              <h2>
                {t.n}. {t.name}
              </h2>
              <ul className="small" style={{ paddingLeft: 18, margin: "0 0 10px" }}>
                {d.sections.map((s) => (
                  <li key={s.title}>{s.title}</li>
                ))}
              </ul>
              <div className="small muted">
                {cells.length} code cells, {ex} of them exercises
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
