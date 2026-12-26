"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MdInline } from "@/components/sc1001/Md";
import { TopicPicker } from "@/components/sc1002/TopicPicker";
import { ALL_CARDS } from "@/data/sc1002";
import { termMatches } from "@/lib/hp1000/grading";
import { shuffle } from "@/lib/sc1001/util";
import { cards } from "@/lib/sc1002/store";
import { topicById } from "@/lib/sc1002/topics";
import type { TCard, TopicId } from "@/lib/sc1002/types";
import { useViewContext } from "@/lib/sync/view";

export function Flashcards({ initialTopic }: { initialTopic?: TopicId }) {
  const progress = cards.useProgress();
  const [topics, setTopics] = useState<TopicId[]>(initialTopic ? [initialTopic] : []);
  const [onlyNew, setOnlyNew] = useState(false);
  const [phase, setPhase] = useState<"setup" | "deck" | "done">("setup");
  const [deck, setDeck] = useState<TCard[]>([]);
  const [pos, setPos] = useState(0);
  const [guess, setGuess] = useState("");
  const [flipped, setFlipped] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);

  const matching = useMemo(() => ALL_CARDS.filter((c) => (!topics.length || topics.includes(c.topic)) && !(onlyNew && progress[c.id]?.last)), [topics, onlyNew, progress]);
  const card = deck[pos];
  useViewContext({ mode: "flashcards", phase, topics, cardId: phase === "deck" ? (card?.id ?? null) : null, flipped });

  const start = (list: TCard[]) => {
    setDeck(shuffle(list));
    setPos(0);
    setGuess("");
    setFlipped(false);
    setMissed([]);
    setPhase("deck");
  };

  const rate = useCallback(
    (ok: boolean) => {
      if (!card) return;
      cards.recordAnswers([{ id: card.id, correct: ok }]);
      if (!ok) {
        // A missed card comes back at the end of the same session.
        setDeck((d) => [...d, card]);
        setMissed((m) => (m.includes(card.id) ? m : [...m, card.id]));
      }
      setGuess("");
      setFlipped(false);
      if (ok && pos + 1 >= deck.length) setPhase("done");
      else setPos(pos + 1);
    },
    [card, pos, deck.length],
  );

  useEffect(() => {
    if (phase !== "deck" || !flipped) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "1" && e.key !== "2") return;
      e.preventDefault(); // or the digit lands in the next card's answer box
      rate(e.key === "2");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, flipped, rate]);

  if (phase === "setup")
    return (
      <div className="card">
        <p style={{ marginTop: 0 }}>Read the clue and recall the term. Typing your answer first is optional. Cards you miss come back at the end.</p>
        <TopicPicker value={topics} onChange={setTopics} />
        <label className="row small" style={{ marginBottom: 14 }}>
          <input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} /> Skip cards I already know
        </label>
        <div className="row">
          {!matching.length && <span className="small muted">You know every card in these topics.</span>}
          <span className="spacer" />
          <button className="btn primary" disabled={!matching.length} onClick={() => start(matching)}>
            Start {matching.length} card{matching.length === 1 ? "" : "s"}
          </button>
        </div>
      </div>
    );

  if (phase === "done") {
    const list = ALL_CARDS.filter((c) => missed.includes(c.id));
    return (
      <div className="card stack">
        <h2>Deck finished</h2>
        {list.length > 0 ? (
          <>
            <p>These took more than one try:</p>
            <ul style={{ paddingLeft: 20 }}>
              {list.map((c) => (
                <li key={c.id}>
                  <strong>{c.back}</strong>: <MdInline text={c.front} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>No missed cards.</p>
        )}
        <div className="row">
          {list.length > 0 && (
            <button className="btn primary" onClick={() => start(list)}>
              Practise {list.length} missed
            </button>
          )}
          <button className="btn" onClick={() => setPhase("setup")}>
            New deck
          </button>
        </div>
      </div>
    );
  }

  const match = guess.trim() ? termMatches(guess, card.back) : null;
  return (
    <div className="stack">
      <div className="row">
        <strong>
          Card {pos + 1} of {deck.length}
        </strong>
        <span className="spacer" />
        <button className="btn sm" onClick={() => setPhase("done")}>
          End
        </button>
      </div>
      <article className="card fc">
        <div className="small muted">{topicById(card.topic).name}</div>
        <div className="fc-front">
          <MdInline text={card.front} />
        </div>
        <input
          key={pos}
          autoFocus
          className="answer-input"
          aria-label="Your answer"
          placeholder="Your answer (optional), then Enter"
          value={guess}
          disabled={flipped}
          onChange={(e) => setGuess(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") setFlipped(true);
          }}
          autoComplete="off"
        />
        {flipped ? (
          <div className="fc-reveal" aria-live="polite">
            <div className="fc-back">{card.back}</div>
            {match !== null && <div className={`verdict small ${match ? "good" : "bad"}`}>{match ? "Your answer matches" : "Your answer differs. Judge whether you meant the same thing."}</div>}
            <p>
              <MdInline text={card.why} />
            </p>
            <div className="row">
              <button className="btn" onClick={() => rate(false)}>
                Missed it (1)
              </button>
              <button className="btn primary" onClick={() => rate(true)}>
                Got it (2)
              </button>
            </div>
          </div>
        ) : (
          <div>
            <button className="btn primary" onClick={() => setFlipped(true)}>
              Show answer
            </button>
          </div>
        )}
      </article>
    </div>
  );
}
