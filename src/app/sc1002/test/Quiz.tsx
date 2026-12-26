"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Code, Md, MdInline } from "@/components/sc1001/Md";
import { TopicPicker } from "@/components/sc1002/TopicPicker";
import { ALL_QUESTIONS } from "@/data/sc1002";
import { sameOutput } from "@/lib/sc1001/judge";
import { shuffle } from "@/lib/sc1001/util";
import { quiz } from "@/lib/sc1002/store";
import { TOPICS, topicById } from "@/lib/sc1002/topics";
import type { TopicId, TQuestion } from "@/lib/sc1002/types";
import { newAttemptId, sessionReport, useAttemptSync } from "@/lib/sync/attempts";
import { useViewContext } from "@/lib/sync/view";

type Response = number | string | undefined;
type Pool = "all" | "unseen" | "wrong";
const COUNTS = [10, 20, 0];

const isRight = (q: TQuestion, r: Response) => (q.kind === "mcq" ? r === q.answer : typeof r === "string" && q.accept.some((a) => sameOutput(a, r.trim())));
const isAnswered = (r: Response) => typeof r === "number" || (typeof r === "string" && r.trim() !== "");

export function Quiz({ initialTopic }: { initialTopic?: TopicId }) {
  const progress = quiz.useProgress();
  const [topics, setTopics] = useState<TopicId[]>(initialTopic ? [initialTopic] : []);
  const [count, setCount] = useState(10);
  const [pool, setPool] = useState<Pool>("all");
  const [phase, setPhase] = useState<"setup" | "quiz" | "done">("setup");
  const [qs, setQs] = useState<TQuestion[]>([]);
  const [pos, setPos] = useState(0);
  const [resp, setResp] = useState<Record<number, Response>>({});
  const [checked, setChecked] = useState<number[]>([]);
  const [run, setRun] = useState<{ id: string; startedAt: number } | null>(null);

  const matching = useMemo(
    () =>
      ALL_QUESTIONS.filter((q) => {
        if (topics.length && !topics.includes(q.topic)) return false;
        const s = progress[q.id];
        return pool === "all" || (pool === "unseen" ? !s : !!s && !s.last);
      }),
    [topics, pool, progress],
  );

  const q = qs[pos];
  const revealed = checked.includes(pos);
  useViewContext({ mode: "quiz", phase, topics, attemptId: phase !== "setup" ? (run?.id ?? null) : null, questionIds: phase === "quiz" && q ? [q.id] : [], revealed });
  useAttemptSync(run && phase !== "setup" ? sessionReport({ course: "sc1002", kind: "quiz", run, title: "SC1002 quiz", ids: qs.map((x) => x.id), resp, checked, done: phase === "done" }) : null);

  const start = (list: TQuestion[]) => {
    setQs(list);
    setPos(0);
    setResp({});
    setChecked([]);
    setRun({ id: newAttemptId("sc1002", "quiz"), startedAt: Date.now() });
    setPhase("quiz");
    window.scrollTo({ top: 0 });
  };

  if (phase === "setup") {
    const n = count ? Math.min(count, matching.length) : matching.length;
    return (
      <div className="card">
        <p style={{ marginTop: 0 }}>Multiple-choice and “what does this print?” questions. You see the explanation after each answer.</p>
        <TopicPicker value={topics} onChange={setTopics} />
        <div className="field">
          <span className="field-label">Questions</span>
          <div className="row">
            {COUNTS.map((c) => (
              <button key={c} className={`chip ${count === c ? "on" : ""}`} aria-pressed={count === c} onClick={() => setCount(c)}>
                {c || "All"}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field-label">Choose from</span>
          <div className="row">
            {(
              [
                ["all", "All questions"],
                ["unseen", "Not seen yet"],
                ["wrong", "Wrong last time"],
              ] as [Pool, string][]
            ).map(([k, label]) => (
              <button key={k} className={`chip ${pool === k ? "on" : ""}`} aria-pressed={pool === k} onClick={() => setPool(k)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          {!n && <span className="small muted">No questions match. Choose another topic or question set.</span>}
          <span className="spacer" />
          <button className="btn primary" disabled={!n} onClick={() => start(shuffle(matching).slice(0, n))}>
            Start {n} question{n === 1 ? "" : "s"}
          </button>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    const marked = checked.map((i) => ({ q: qs[i], ok: isRight(qs[i], resp[i]) }));
    const right = marked.filter((m) => m.ok).length;
    const missed = marked.filter((m) => !m.ok).map((m) => m.q);
    return (
      <div className="card stack">
        <h2>
          {right} of {marked.length} correct
        </h2>
        {marked.length > 0 && (
          <table className="notes-table">
            <thead>
              <tr>
                <th>Topic</th>
                <th>Correct</th>
              </tr>
            </thead>
            <tbody>
              {TOPICS.filter((t) => marked.some((m) => m.q.topic === t.id)).map((t) => {
                const rows = marked.filter((m) => m.q.topic === t.id);
                return (
                  <tr key={t.id}>
                    <td>
                      <Link href={`/sc1002/learn/${t.id}`}>{t.name}</Link>
                    </td>
                    <td>
                      {rows.filter((m) => m.ok).length} of {rows.length}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <div className="row">
          {missed.length > 0 && (
            <button className="btn primary" onClick={() => start(shuffle(missed))}>
              Retry {missed.length} missed
            </button>
          )}
          <button className="btn" onClick={() => setPhase("setup")}>
            New quiz
          </button>
        </div>
      </div>
    );
  }

  const r = resp[pos];
  const ok = isRight(q, r);
  const check = () => {
    if (revealed || !isAnswered(r)) return;
    setChecked((c) => [...c, pos]);
    quiz.recordAnswers([{ id: q.id, correct: ok }]);
  };
  const next = () => (pos + 1 < qs.length ? setPos(pos + 1) : setPhase("done"));

  return (
    <div className="stack">
      <div className="row">
        <strong>
          Question {pos + 1} of {qs.length}
        </strong>
        <span className="spacer" />
        <button className="btn sm" onClick={() => setPhase("done")}>
          End quiz
        </button>
      </div>
      <div className="bar">
        <div style={{ width: `${(100 * checked.length) / qs.length}%`, background: "var(--accent)" }} />
      </div>
      <article className={`card q ${revealed ? (ok ? "correct" : "wrong") : ""}`}>
        <div className="q-head small muted">
          {topicById(q.topic).name} · {q.sub}
        </div>
        <Md text={q.prompt} />
        {q.code && <Code code={q.code} />}
        {q.kind === "mcq" ? (
          <div className="opts">
            {q.options.map((o, i) => {
              const cls = revealed ? (i === q.answer ? "right" : i === r ? "wrongsel" : "") : i === r ? "sel" : "";
              return (
                <button key={i} className={`opt ${cls}`} disabled={revealed} aria-pressed={i === r} onClick={() => setResp((x) => ({ ...x, [pos]: i }))}>
                  <span className="letter">{"ABCD"[i]}</span>
                  <MdInline text={o} />
                </button>
              );
            })}
          </div>
        ) : (
          <textarea
            className="answer-input mono"
            rows={2}
            aria-label="Exact output"
            placeholder="Type the exact output"
            value={typeof r === "string" ? r : ""}
            disabled={revealed}
            onChange={(e) => setResp((x) => ({ ...x, [pos]: e.target.value }))}
            spellCheck={false}
          />
        )}
        {revealed && (
          <div className="solution" aria-live="polite">
            <div className={`verdict ${ok ? "good" : "bad"}`}>{ok ? "Correct" : "Not quite"}</div>
            {!ok && q.kind === "output" && <pre className="code">{q.accept[0]}</pre>}
            <Md text={q.explain} />
          </div>
        )}
        <div className="row" style={{ marginTop: 14 }}>
          <span className="spacer" />
          {revealed ? (
            <button className="btn primary" onClick={next}>
              {pos + 1 < qs.length ? "Next" : "See results"}
            </button>
          ) : (
            <button className="btn primary" disabled={!isAnswered(r)} onClick={check}>
              Check
            </button>
          )}
        </div>
      </article>
    </div>
  );
}
