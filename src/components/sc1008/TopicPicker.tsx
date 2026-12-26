"use client";

import { topicStats, useProgress } from "@/lib/sc1008/store";
import { PARTS, TOPICS } from "@/lib/sc1008/topics";
import type { TopicId } from "@/lib/sc1008/types";

/** Topic chips. An empty selection means every topic. */
export function TopicPicker({ value, onChange }: { value: TopicId[]; onChange: (v: TopicId[]) => void }) {
  const progress = useProgress();
  const learnt = TOPICS.filter((t) => topicStats(progress, t.id).stepsDone > 0).map((t) => t.id);
  const is = (ids: TopicId[]) => ids.length === value.length && ids.every((id) => value.includes(id));
  return (
    <div className="field">
      <span className="field-label">Topics</span>
      <div className="row" style={{ marginBottom: 8 }}>
        <button className={`chip ${value.length === 0 ? "on" : ""}`} aria-pressed={value.length === 0} onClick={() => onChange([])}>
          All topics
        </button>
        {learnt.length > 0 && learnt.length < TOPICS.length && (
          <button className={`chip ${is(learnt) ? "on" : ""}`} aria-pressed={is(learnt)} onClick={() => onChange(learnt)}>
            Topics I&apos;ve started
          </button>
        )}
        {PARTS.map((p) => {
          const ids = TOPICS.filter((t) => t.lang === p.lang).map((t) => t.id);
          return (
            <button key={p.lang} className={`chip ${is(ids) ? "on" : ""}`} aria-pressed={is(ids)} onClick={() => onChange(ids)}>
              {p.lang === "c" ? "C only" : "C++ only"}
            </button>
          );
        })}
      </div>
      <div className="row">
        {TOPICS.map((t) => {
          const on = value.includes(t.id);
          return (
            <button key={t.id} className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== t.id) : [...value, t.id])}>
              <span className="dot" style={{ background: t.color, marginRight: 6 }} />
              {t.n}. {t.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
