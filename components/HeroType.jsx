"use client";
import { useEffect, useRef, useState } from "react";

/* Borderless animated hero: a question types out, the agent's steps light up
   in sequence, then the grounded answer types in — looping through samples.
   No card/box — sits directly on the canvas. */

const SAMPLES = [
  {
    q: "What drove revenue growth in Q3?",
    a: "Revenue grew 18% YoY to $4.2M, driven by enterprise expansion and higher net-revenue retention. Gross margin improved to 71%.",
    cites: ["1"],
  },
  {
    q: "Summarize the market outlook.",
    a: "The agentic-RAG segment is projected to grow at a 38% CAGR through 2028, as teams favour grounded, cited answers over open-ended chat.",
    cites: ["2"],
  },
  {
    q: "How does the agent stay grounded?",
    a: "It retrieves, grades and compresses your sources, then reflects on its own answer — retrying retrieval until every claim is fully supported.",
    cites: [],
  },
];

const STEPS = ["Route", "Retrieve", "Grade", "Generate", "Reflect"];

export default function HeroType() {
  const [idx, setIdx] = useState(0);
  const [qText, setQText] = useState("");
  const [step, setStep] = useState(-1);
  const [aText, setAText] = useState("");
  const [cites, setCites] = useState(false);
  const timers = useRef([]);

  const sample = SAMPLES[idx % SAMPLES.length];

  useEffect(() => {
    let cancelled = false;
    const s = SAMPLES[idx % SAMPLES.length];
    const at = (fn, ms) => { timers.current.push(setTimeout(() => !cancelled && fn(), ms)); };

    setQText(""); setStep(-1); setAText(""); setCites(false);
    let t = 300;

    for (let i = 1; i <= s.q.length; i++) { const n = i; at(() => setQText(s.q.slice(0, n)), t); t += 42; }
    t += 350;
    for (let i = 0; i < STEPS.length; i++) { const n = i; at(() => setStep(n), t); t += 320; }
    at(() => setStep(STEPS.length), t); t += 260;
    for (let i = 1; i <= s.a.length; i++) { const n = i; at(() => setAText(s.a.slice(0, n)), t); t += 20; }
    at(() => setCites(true), t); t += 200;
    t += 2800;
    at(() => setIdx((v) => v + 1), t);

    return () => { cancelled = true; timers.current.forEach(clearTimeout); timers.current = []; };
  }, [idx]);

  const answering = step >= 0;
  const typingQ = qText.length < sample.q.length;

  return (
    <div className="ht">
      <div className="ht-q">
        <span className="ht-q-label">You ask</span>
        <p className="ht-q-text">{qText}{typingQ && <span className="ht-caret" />}</p>
      </div>

      <div className={"ht-steps" + (answering ? " show" : "")}>
        {STEPS.map((s, i) => (
          <span className={"ht-step" + (i <= step ? " on" : "")} key={s}>
            <i className="ti ti-check" />{s}
          </span>
        ))}
      </div>

      <div className={"ht-a" + (aText ? " show" : "")}>
        <span className="ht-a-label"><i className="ti ti-sparkles" /> Insightra</span>
        <p>
          {aText}
          {cites && sample.cites.map((c) => <span key={c} className="ht-cite">{c}</span>)}
          {aText && !cites && <span className="ht-caret" />}
        </p>
      </div>
    </div>
  );
}
