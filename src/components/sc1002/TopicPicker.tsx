import { TOPICS } from "@/lib/sc1002/topics";
import type { TopicId } from "@/lib/sc1002/types";

/** Topic chips shared by the three modes. An empty selection means every topic. */
export function TopicPicker({ value, onChange }: { value: TopicId[]; onChange: (v: TopicId[]) => void }) {
  return (
    <div className="field">
      <span className="field-label">Topics</span>
      <div className="row">
        <button className={`chip ${value.length === 0 ? "on" : ""}`} aria-pressed={value.length === 0} onClick={() => onChange([])}>
          All topics
        </button>
        {TOPICS.map((t) => {
          const on = value.includes(t.id);
          return (
            <button key={t.id} className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== t.id) : [...value, t.id])}>
              {t.n}. {t.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
