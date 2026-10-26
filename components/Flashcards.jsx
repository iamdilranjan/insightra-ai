"use client";

import { useState } from "react";

export default function Flashcards({ data }) {
  const cards = data.cards || [];
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (!cards.length) return null;
  const go = (d) => { setFlipped(false); setI((p) => (p + d + cards.length) % cards.length); };

  return (
    <div className="nb-flash">
      <div className={"nb-flash-card" + (flipped ? " flipped" : "")} onClick={() => setFlipped((f) => !f)}>
        <div className="nb-flash-inner">
          <div className="nb-flash-face nb-flash-front">
            <span className="nb-flash-tag">Question</span>
            <p>{cards[i].front}</p>
            <span className="nb-flash-hint"><i className="ti ti-click" /> Tap to reveal</span>
          </div>
          <div className="nb-flash-face nb-flash-back">
            <span className="nb-flash-tag">Answer</span>
            <p>{cards[i].back}</p>
          </div>
        </div>
      </div>

      <div className="nb-flash-nav">
        <button className="btn btn-icon nb-icon-btn" onClick={() => go(-1)}><i className="ti ti-chevron-left" /></button>
        <div className="nb-flash-dots">
          {cards.map((_, k) => <span key={k} className={"nb-flash-dot" + (k === i ? " active" : "")} onClick={() => { setFlipped(false); setI(k); }} />)}
        </div>
        <button className="btn btn-icon nb-icon-btn" onClick={() => go(1)}><i className="ti ti-chevron-right" /></button>
      </div>
      <div className="nb-flash-count">{i + 1} / {cards.length}</div>
    </div>
  );
}
