"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Md, MdInline } from "@/components/sc1001/Md";
import { Example } from "@/components/sc1008/CodePad";
import { TopicPicker } from "@/components/sc1008/TopicPicker";
import { sameOutput } from "@/lib/sc1001/judge";
import { shuffle } from "@/lib/sc1001/util";
import { QUESTIONS } from "@/lib/sc1008/bank";
import { fullProgram } from "@/lib/sc1008/snippet";
import { recordAnswers, useProgress } from "@/lib/sc1008/store";
import { TOPICS, topicById } from "@/lib/sc1008/topics";
import type { Question, TopicId } from "@/lib/sc1008/types";
import { useViewContext } from "@/lib/sync/view";

type Pool = "smart" | "all" | "missed";
type Kind = "all" | "output" | "mcq";
interface Item {
  q: Question;
  /** Shuffled option order (indices into q.options). */
  order: number[];
}
interface Answer {
  text: string;
  correct: boolean;
}

export function QuizEntry() {
  const asked = useSearchParams().get("topic");
  const topic = TOPICS.find((t) => t.id === asked)?.id;
  return <Quiz key={topic ?? "all"} initial={topic} />;
}

function Quiz({ initial }: { initial?: TopicId }) {
  const progress = useProgress();
  const [topics, setTopics] = useState<TopicId[]>(initial ? [initial] : []);
  const [pool, setPool] = useState<Pool>("smart");
  const [kind, setKind] = useState<Kind>("all");
  const [count, setCount] = useState(10);
  const [items, setItems] = useState<Item[] | null>(null);
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [text, setText] = useState("");

  const matching = QUESTIONS.filter((q) => {
    const p = progress[q.id];
    return (!topics.length || topics.includes(q.topic)) && (kind === "all" || q.kind === kind) && (pool !== "missed" || (p && !p.last));
  });

  const start = (from: Question[], n: number) => {
    let list = shuffle(from);
    if (pool === "smart") {
      // Missed first, then unseen, then the ones answered right longest ago.
      const rank = (q: Question) => (progress[q.id] ? (progress[q.id].last ? 2 : 0) : 1);
      list = list.sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? progress[a.id].ts - progress[b.id].ts : 0));
    }
    setItems(shuffle(list.slice(0, n)).map((q) => ({ q, order: q.kind === "mcq" ? shuffle(q.options.map((_, i) => i)) : [] })));
    setAt(0);
    setAnswers({});
    setText("");
  };

  const item = items?.[at];
  useViewContext({ mode: "quiz", topics, questionId: item?.q.id ?? null });

  if (!items) {
    return (
      <div className="page narrow">
        <div className="small muted">
          <Link href="/sc1008/test">Test</Link> / Concept quiz
        </div>
        <h1>Concept quiz</h1>
        <p className="lead">Each answer is marked straight away, with an explanation.</p>
        <div className="card">
          <TopicPicker value={topics} onChange={setTopics} />
          <Choice label="Questions" value={pool} onChange={setPool} options={[["smart", "Recommended for me"], ["all", "Random"], ["missed", "Only ones I got wrong"]]} />
          <p className="small muted" style={{ marginTop: -10 }}>
            Recommended puts questions you missed first, then new ones, then those you last saw longest ago.
          </p>
          <Choice label="Type" value={kind} onChange={setKind} options={[["all", "Mixed"], ["output", "Predict the output"], ["mcq", "Multiple choice"]]} />
          <Choice label="How many" value={count} onChange={setCount} options={[[5, "5"], [10, "10"], [20, "20"], [999, "All"]]} />
          <div className="row">
            <span className="small muted">
              {matching.length} question{matching.length === 1 ? "" : "s"} match
            </span>
            <span className="spacer" />
            <button className="btn primary" disabled={!matching.length} onClick={() => start(matching, count)}>
              Start {Math.min(count, matching.length)} questions →
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!item) {
    const seen = items.filter((i) => answers[i.q.id]);
    const wrong = seen.filter((i) => !answers[i.q.id].correct).map((i) => i.q);
    const review = TOPICS.filter((t) => wrong.some((q) => q.topic === t.id));
    return (
      <div className="page narrow stack">
        <h1>
          {seen.length - wrong.length} of {seen.length} right
        </h1>
        <div className="row">
          {wrong.length > 0 && (
            <button className="btn primary" onClick={() => start(wrong, wrong.length)}>
              Retry the {wrong.length} I missed
            </button>
          )}
          <button className="btn" onClick={() => setItems(null)}>
            New quiz
          </button>
          <Link className="btn" href="/sc1008/test">
            Back to Test
          </Link>
        </div>
        {review.length > 0 && (
          <div className="card">
            <h3>Lessons to review</h3>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {review.map((t) => (
                <li key={t.id}>
                  <Link href={`/sc1008/learn/${t.id}`}>{t.name}</Link> <span className="small muted">— {wrong.filter((q) => q.topic === t.id).length} missed</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  const { q, order } = item;
  const a = answers[q.id];
  const meta = topicById(q.topic);
  const answer = (value: string, correct: boolean) => {
    if (a) return;
    setAnswers((x) => ({ ...x, [q.id]: { text: value, correct } }));
    recordAnswers([{ id: q.id, correct }]);
  };
  const next = () => {
    setAt((i) => i + 1);
    setText("");
  };

  return (
    <div className="page narrow stack">
      <div className="row">
        <h2 style={{ margin: 0 }}>
          Question {at + 1} of {items.length}
        </h2>
        <span className="spacer" />
        <button className="btn sm" onClick={() => setAt(items.length)}>
          End quiz
        </button>
      </div>
      <div className="bar">
        <div style={{ width: `${(100 * at) / items.length}%`, background: "var(--accent)" }} />
      </div>
      <article key={q.id} className={`card q ${a ? (a.correct ? "correct" : "wrong") : ""}`}>
        <div className="q-head small muted">
          <span className="dot" style={{ background: meta.color }} />
          {meta.name} · {q.lang === "c" ? "C" : "C++"}
        </div>
        <Md text={q.prompt ?? "What is the exact output?"} />
        {q.code && (
          <>
            <pre className="code">{q.code}</pre>
            <p className="small muted" style={{ marginTop: -4 }}>
              #include lines are left out{/\bmain\s*\(/.test(q.code) ? "" : ", and so is main()"}.
            </p>
          </>
        )}
        {q.kind === "mcq" ? (
          <div className="opts">
            {order.map((o, i) => {
              const chosen = a?.text === String(o);
              return (
                <button key={o} className={`opt ${a ? (o === q.answer ? "right" : chosen ? "wrongsel" : "") : ""}`} disabled={!!a} onClick={() => answer(String(o), o === q.answer)}>
                  <span className="letter">{String.fromCharCode(65 + i)}</span>
                  <span className="md">
                    <MdInline text={q.options[o]} />
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <form
            className="row"
            style={{ marginTop: 14 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (a) next();
              else if (text.trim()) answer(text, sameOutput(text.trim(), q.answer));
            }}
          >
            <input
              autoFocus
              aria-label="Exact output"
              className="answer-input"
              style={{ flex: 1, minWidth: 180 }}
              placeholder="Type exactly what is printed"
              value={text}
              readOnly={!!a}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
            />
            {!a && (
              <button className="btn primary" disabled={!text.trim()}>
                Check
              </button>
            )}
          </form>
        )}
        {a && (
          <div className="solution" aria-live="polite">
            <div className={`verdict ${a.correct ? "good" : "bad"}`}>{a.correct ? "✓ Correct" : "✗ Not quite"}</div>
            {q.kind === "output" && !a.correct && (
              <p style={{ margin: "6px 0" }}>
                The output is <code className="ans-code">{q.answer}</code>
              </p>
            )}
            <Md text={q.why} />
            {q.code && (q.kind === "output" || q.verify) && <Example lang={q.lang} code={fullProgram(q.lang, q.code)} label="Run it" />}
            <div className="row" style={{ marginTop: 10 }}>
              <Link href={`/sc1008/learn/${q.topic}`} className="small">
                Open the lesson
              </Link>
              <span className="spacer" />
              <button className="btn primary" onClick={next}>
                {at + 1 === items.length ? "See results" : "Next →"}
              </button>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}

function Choice<T extends string | number>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="row">
        {options.map(([k, name]) => (
          <button key={k} className={`chip ${value === k ? "on" : ""}`} aria-pressed={value === k} onClick={() => onChange(k)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
