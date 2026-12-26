"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Md } from "@/components/sc1001/Md";
import { CodePad, Example } from "@/components/sc1008/CodePad";
import { CONTENT } from "@/data/sc1008";
import { stepId } from "@/lib/sc1008/bank";
import { recordAnswers, useProgress } from "@/lib/sc1008/store";
import { TOPICS, topicById } from "@/lib/sc1008/topics";
import type { TopicId } from "@/lib/sc1008/types";
import { useViewContext } from "@/lib/sync/view";

export function Lesson({ topic }: { topic: TopicId }) {
  const meta = topicById(topic);
  const { steps } = CONTENT[topic];
  const progress = useProgress();
  const done = (i: number) => !!progress[stepId(topic, i)]?.correct;
  const firstOpen = steps.findIndex((_, i) => !done(i));
  // Until you pick a step, show the first unfinished one.
  const [picked, setPicked] = useState<number | null>(null);
  const at = picked ?? Math.max(firstOpen, 0);
  const step = steps[at];
  const top = useRef<HTMLDivElement>(null);
  const next = TOPICS[TOPICS.findIndex((t) => t.id === topic) + 1];
  const last = at === steps.length - 1;
  useViewContext({ mode: "learn", topic, step: step.title });

  const go = (i: number) => {
    setPicked(i);
    top.current?.scrollIntoView({ block: "start" });
  };
  const complete = () => {
    setPicked(at); // stay here: finishing a step moves "first unfinished"
    if (!done(at)) recordAnswers([{ id: stepId(topic, at), correct: true }]);
  };

  return (
    <div className="page" ref={top} style={{ scrollMarginTop: 56 }}>
      <div className="small muted">
        <Link href="/sc1008/learn">Learn</Link> / Topic {meta.n}
      </div>
      <h1>{meta.name}</h1>
      <p className="lead small">Scope: {meta.source}</p>
      <div className="learn-layout">
        <nav className="toc" aria-label="Steps">
          {steps.map((s, i) => (
            <button key={s.title} className={`step-link ${i === at ? "on" : ""} ${done(i) ? "done" : ""}`} onClick={() => go(i)} aria-current={i === at ? "step" : undefined}>
              <span className="mark">{done(i) ? "✓" : i + 1}</span>
              {s.title}
            </button>
          ))}
        </nav>
        <article className="card" key={at}>
          <div className="small muted">
            Step {at + 1} of {steps.length}
          </div>
          <h2>{step.title}</h2>
          <Md text={step.body.join("\n")} />
          {step.example && (
            <>
              <h3 style={{ marginTop: 20 }}>Example</h3>
              <Example lang={meta.lang} code={step.example.code} stdin={step.example.stdin} />
              {step.example.tryThis && (
                <div className="callout intuition">
                  <div className="callout-title">Try this</div>
                  <Md text={step.example.tryThis} />
                </div>
              )}
            </>
          )}
          {step.task && (
            <section className="task">
              <h3>Your turn {done(at) && <span style={{ color: "var(--good)" }}>✓ done</span>}</h3>
              <Md text={step.task.prompt.join("\n")} />
              <CodePad draftKey={stepId(topic, at)} lang={meta.lang} starter={step.task.starter} exercise={step.task} onResult={(ok) => ok && complete()} />
            </section>
          )}
          <div className="row" style={{ marginTop: 20 }}>
            {at > 0 && (
              <button className="btn" onClick={() => go(at - 1)}>
                ← Back
              </button>
            )}
            <span className="spacer" />
            {!last && (
              <button
                className={`btn ${done(at) || !step.task ? "primary" : ""}`}
                onClick={() => {
                  // Steps without a task count as done once read.
                  if (!step.task) complete();
                  go(at + 1);
                }}
              >
                {step.task && !done(at) ? "Skip for now →" : "Next step →"}
              </button>
            )}
            {last && !step.task && !done(at) && (
              <button className="btn primary" onClick={complete}>
                Mark as done
              </button>
            )}
          </div>
          {last && (
            <div className="callout intuition" style={{ marginTop: 20 }}>
              <div className="callout-title">End of this topic</div>
              <div className="row">
                <Link className="btn" href={`/sc1008/test/quiz?topic=${topic}`}>
                  Quiz on {meta.name}
                </Link>
                <Link className="btn" href={`/sc1008/test/code?topic=${topic}`}>
                  Coding questions
                </Link>
                {next && (
                  <Link className="btn" href={`/sc1008/learn/${next.id}`}>
                    Next topic: {next.name} →
                  </Link>
                )}
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
