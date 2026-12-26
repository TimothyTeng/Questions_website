"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TOPICS } from "@/lib/sc1002/topics";
import { CodeList } from "./CodeList";
import { Flashcards } from "./Flashcards";
import { Quiz } from "./Quiz";

const MODES = [
  { id: "quiz", label: "Quiz" },
  { id: "code", label: "Coding" },
  { id: "cards", label: "Flashcards" },
] as const;

export function TestHub() {
  const params = useSearchParams();
  const mode = MODES.find((m) => m.id === params.get("mode"))?.id ?? "quiz";
  const topic = TOPICS.find((t) => t.id === params.get("topic"))?.id;
  const key = topic ?? "all"; // a new topic in the URL starts that mode afresh
  return (
    <div className="page narrow stack">
      <h1>Test yourself</h1>
      <nav className="row" aria-label="Test type">
        {MODES.map((m) => (
          <Link key={m.id} className={`chip ${m.id === mode ? "on" : ""}`} aria-current={m.id === mode ? "page" : undefined} href={`/sc1002/test?mode=${m.id}${topic ? `&topic=${topic}` : ""}`}>
            {m.label}
          </Link>
        ))}
      </nav>
      {mode === "quiz" && <Quiz key={key} initialTopic={topic} />}
      {mode === "code" && <CodeList key={key} initialTopic={topic} />}
      {mode === "cards" && <Flashcards key={key} initialTopic={topic} />}
    </div>
  );
}
