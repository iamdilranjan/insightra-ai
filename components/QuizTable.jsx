"use client";

import { useState } from "react";

const LETTERS = ["A", "B", "C", "D", "E"];

export default function QuizTable({ data }) {
  const items = data.items || [];
  const [answers, setAnswers] = useState({}); // qIndex -> optIndex
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const score = items.reduce((n, it, i) => n + (answers[i] === it.answer ? 1 : 0), 0);
  const pct = items.length ? Math.round((score / items.length) * 100) : 0;
  const verdict = pct >= 80 ? "Excellent" : pct >= 50 ? "Good effort" : "Keep studying";

  const pick = (qi, oi) => { if (!submitted) setAnswers((a) => ({ ...a, [qi]: oi })); };
  const reset = () => { setAnswers({}); setSubmitted(false); };

  return (
    <div className="qz">
      <div className="qz-bar">
        {!submitted ? (
          <>
            <span className="qz-count">{answeredCount} / {items.length} answered</span>
            <button className="btn btn-sm btn-primary qz-btn" onClick={() => setSubmitted(true)} disabled={answeredCount === 0}>
              <i className="ti ti-circle-check" /> Submit
            </button>
          </>
        ) : (
          <>
            <div className="qz-score">
              <span className={"qz-score-num tone-" + (pct >= 80 ? "success" : pct >= 50 ? "secondary" : "danger")}>{score}<span>/{items.length}</span></span>
              <span className="qz-score-meta">{pct}% · {verdict}</span>
            </div>
            <button className="btn btn-sm btn-outline-secondary qz-btn" onClick={reset}><i className="ti ti-refresh" /> Retry</button>
          </>
        )}
      </div>

      <ol className="qz-list">
        {items.map((it, qi) => {
          const chosen = answers[qi];
          return (
            <li className="qz-q" key={qi}>
              <div className="qz-q-text"><span className="qz-q-num">{qi + 1}</span>{it.q}</div>
              <div className="qz-opts">
                {it.options.map((o, oi) => {
                  const isChosen = chosen === oi;
                  const isCorrect = it.answer === oi;
                  let state = "";
                  if (submitted) {
                    if (isCorrect) state = "correct";
                    else if (isChosen) state = "wrong";
                  } else if (isChosen) state = "chosen";
                  return (
                    <button key={oi} className={"qz-opt " + state} onClick={() => pick(qi, oi)} disabled={submitted}>
                      <span className="qz-opt-letter">{LETTERS[oi]}</span>
                      <span className="qz-opt-text">{o}</span>
                      {submitted && isCorrect && <i className="ti ti-check qz-opt-mark" />}
                      {submitted && isChosen && !isCorrect && <i className="ti ti-x qz-opt-mark" />}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
