"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";
import { TopicPicker } from "@/components/sc1008/TopicPicker";
import { shuffle } from "@/lib/sc1001/util";
import { CARDS } from "@/lib/sc1008/bank";
import { recordCards, useCardProgress } from "@/lib/sc1008/store";
import { topicById } from "@/lib/sc1008/topics";
import type { Card, TopicId } from "@/lib/sc1008/types";
import { useViewContext } from "@/lib/sync/view";

export function Flashcards() {
  const progress = useCardProgress();
  const [topics, setTopics] = useState<TopicId[]>([]);
  const [onlyUnknown, setOnlyUnknown] = useState(true);
  const [deck, setDeck] = useState<Card[] | null>(null);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);
  const [size, setSize] = useState(0);

  const matching = CARDS.filter((c) => (!topics.length || topics.includes(c.topic)) && (!onlyUnknown || !progress[c.id]?.last));
  const card = deck?.[pos];
  useViewContext({ mode: "flashcards", topics, cardId: card?.id ?? null, flipped });

  const start = (cards: Card[]) => {
    setDeck(shuffle(cards));
    setSize(cards.length);
    setPos(0);
    setFlipped(false);
    setMissed([]);
  };
  const rate = (ok: boolean) => {
    if (!card || !deck) return;
    recordCards([{ id: card.id, correct: ok }]);
    if (!ok) {
      // A missed card comes back at the end of the deck until you know it.
      setDeck([...deck, card]);
      setMissed((m) => (m.includes(card.id) ? m : [...m, card.id]));
    }
    setPos(pos + 1);
    setFlipped(false);
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!card || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!flipped && (e.key === " " || e.key === "Enter")) {
      e.preventDefault();
      setFlipped(true);
    } else if (flipped && e.key === "1") rate(false);
    else if (flipped && e.key === "2") rate(true);
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  if (!deck)
    return (
      <div className="page narrow">
        <div className="small muted">
          <Link href="/sc1008/test">Test</Link> / Flashcards
        </div>
        <h1>Flashcards</h1>
        <p className="lead">Answer in your head, turn the card over, then mark yourself.</p>
        <div className="card">
          <TopicPicker value={topics} onChange={setTopics} />
          <div className="field">
            <span className="field-label">Cards</span>
            <div className="row">
              <button className={`chip ${onlyUnknown ? "on" : ""}`} aria-pressed={onlyUnknown} onClick={() => setOnlyUnknown(true)}>
                Not known yet
              </button>
              <button className={`chip ${onlyUnknown ? "" : "on"}`} aria-pressed={!onlyUnknown} onClick={() => setOnlyUnknown(false)}>
                All
              </button>
            </div>
          </div>
          <div className="row">
            {!matching.length && <span className="small muted">You know every card here. Choose All to go over them again.</span>}
            <span className="spacer" />
            <button className="btn primary" disabled={!matching.length} onClick={() => start(matching)}>
              Start {matching.length} card{matching.length === 1 ? "" : "s"} →
            </button>
          </div>
        </div>
      </div>
    );

  if (!card) {
    const again = CARDS.filter((c) => missed.includes(c.id));
    return (
      <div className="page narrow stack">
        <h1>Deck finished</h1>
        <p className="lead">
          {size - again.length} of {size} known first time.
        </p>
        <div className="row">
          {again.length > 0 && (
            <button className="btn primary" onClick={() => start(again)}>
              Repeat the {again.length} I missed
            </button>
          )}
          <button className="btn" onClick={() => setDeck(null)}>
            New deck
          </button>
          <Link className="btn" href="/sc1008/test">
            Back to Test
          </Link>
        </div>
      </div>
    );
  }

  const meta = topicById(card.topic);
  return (
    <div className="page narrow stack">
      <div className="row">
        <h2 style={{ margin: 0 }}>
          Card {pos + 1} of {deck.length}
        </h2>
        <span className="spacer" />
        <button className="btn sm" onClick={() => setDeck(null)}>
          End
        </button>
      </div>
      <div className="bar">
        <div style={{ width: `${(100 * pos) / deck.length}%`, background: "var(--accent)" }} />
      </div>
      <article className="card fc" style={{ borderTop: `4px solid ${meta.color}` }}>
        <div className="small muted">{meta.name}</div>
        <div className="front">{card.front}</div>
        {flipped ? (
          <div className="back" aria-live="polite">
            <p style={{ marginTop: 0 }}>{card.back}</p>
            {card.code && <pre className="code">{card.code}</pre>}
            <div className="row">
              <button className="btn" onClick={() => rate(false)}>
                Not yet <span className="kbd">1</span>
              </button>
              <span className="spacer" />
              <button className="btn primary" onClick={() => rate(true)}>
                I knew it <span className="kbd">2</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="row" style={{ marginTop: "auto" }}>
            <span className="spacer" />
            <button className="btn primary" onClick={() => setFlipped(true)}>
              Show answer <span className="kbd">Space</span>
            </button>
          </div>
        )}
      </article>
    </div>
  );
}
