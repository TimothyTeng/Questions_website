"use client";

import Link from "next/link";
import { Md } from "@/components/sc1001/Md";
import { CodePad } from "@/components/sc1008/CodePad";
import { PROBLEMS, problemBySlug, problemId } from "@/lib/sc1008/bank";
import { recordAnswers, useProgress } from "@/lib/sc1008/store";
import { topicById } from "@/lib/sc1008/topics";
import { useViewContext } from "@/lib/sync/view";

export function Workspace({ slug }: { slug: string }) {
  const p = problemBySlug(slug)!;
  const meta = topicById(p.topic);
  const solved = !!useProgress()[problemId(slug)]?.correct;
  const next = PROBLEMS[PROBLEMS.findIndex((x) => x.slug === slug) + 1];
  const [input, output] = p.tests[0];
  useViewContext({ mode: "code", slug, topic: p.topic });
  return (
    <div className="ide">
      <section className="ide-problem">
        <div className="small muted" style={{ marginBottom: 8 }}>
          <Link href="/sc1008/test/code">Coding questions</Link> / {meta.name}
        </div>
        <h1 style={{ fontSize: "1.4rem" }}>{p.title}</h1>
        <div className="row" style={{ marginBottom: 12 }}>
          <span className={`badge diff-${p.difficulty}`}>{p.difficulty === "easy" ? "Easy" : "Medium"}</span>
          {p.official && <span className="badge">NTU {p.official}</span>}
          {solved && (
            <span className="small" style={{ color: "var(--good)" }}>
              ✓ Solved
            </span>
          )}
        </div>
        <Md text={p.statement.join("\n")} />
        {input && (
          <div className="sample">
            <div className="sample-label">Sample input</div>
            <pre className="code">{input}</pre>
          </div>
        )}
        <div className="sample">
          <div className="sample-label">Expected output</div>
          <pre className="code">{output}</pre>
        </div>
        <p className="small muted">
          {p.tests.length === 1 ? "There is 1 test." : `There are ${p.tests.length} tests.`} Your code is saved in this browser as you type.
        </p>
        <div className="row">
          <Link href={`/sc1008/learn/${p.topic}`}>Open the lesson</Link>
          <span className="spacer" />
          {next && <Link href={`/sc1008/test/code/${next.slug}`}>Next: {next.title} →</Link>}
        </div>
      </section>
      <section className="ide-right">
        <CodePad fill draftKey={problemId(slug)} lang={p.lang} starter={p.starter} exercise={p} onResult={(correct) => recordAnswers([{ id: problemId(slug), correct }])} />
      </section>
    </div>
  );
}
