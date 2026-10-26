"use client";

import { useEffect, useRef, useState } from "react";

const STEPS = [
  { icon: "ti-route", label: "Routing to your sources" },
  { icon: "ti-search", label: "Retrieving 8 chunks" },
  { icon: "ti-checklist", label: "Grading — 5 relevant" },
  { icon: "ti-message-2", label: "Generating answer" },
  { icon: "ti-shield-check", label: "Grounded — no hallucination" },
];

const SAMPLES = [
  { q: "What was total revenue and its YoY change?", a: "Total revenue was $4.28B, up 12.4% year over year — led by a 21% rise in the services segment.", cite: 2 },
  { q: "Summarize the key risk factors.", a: "The main risks are FX exposure (~40% of revenue), supply-chain concentration, and regulatory change in two markets.", cite: 1 },
  { q: "How did operating margin move?", a: "Operating margin improved 130 bps to 18.6%, driven by tighter cost control and a better product mix.", cite: 1 },
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function HeroDemo() {
  const [qIndex, setQIndex] = useState(0);
  const [done, setDone] = useState(0);
  const [answer, setAnswer] = useState("");
  const [typing, setTyping] = useState(true);
  const runRef = useRef(0);

  useEffect(() => {
    const token = ++runRef.current;
    setDone(0);
    setAnswer("");
    setTyping(true);
    (async () => {
      for (let i = 0; i < STEPS.length; i++) {
        await wait(460);
        if (runRef.current !== token) return;
        setDone(i + 1);
      }
      await wait(260);
      const full = SAMPLES[qIndex].a;
      for (let k = 1; k <= full.length; k++) {
        await wait(15);
        if (runRef.current !== token) return;
        setAnswer(full.slice(0, k));
      }
      setTyping(false);
      await wait(3800);
      if (runRef.current === token) setQIndex((q) => (q + 1) % SAMPLES.length);
    })();
    return () => { runRef.current++; };
  }, [qIndex]);

  const s = SAMPLES[qIndex];

  return (
    <div className="hd">
      <div className="hd-card">
        <div className="hd-bar">
          <span className="hd-dot" /><span className="hd-dot" /><span className="hd-dot" />
          <span className="hd-title"><span className="hd-live" /> Insightra · live</span>
        </div>

        <div className="hd-body">
          <div className="hd-q"><i className="ti ti-user" /> {s.q}</div>

          <ul className="hd-steps">
            {STEPS.map((st, i) => {
              const state = i < done ? "done" : i === done ? "active" : "idle";
              return (
                <li key={i} className={"hd-step " + state}>
                  <span className="hd-step-ic">
                    <i className={"ti " + (state === "done" ? "ti-check" : state === "active" ? "ti-loader-2" : st.icon)} />
                  </span>
                  {st.label}
                </li>
              );
            })}
          </ul>

          {done >= STEPS.length && (
            <div className="hd-answer">
              {answer}
              {answer && <sup className="hd-cite">{s.cite}</sup>}
              {typing && <span className="hd-caret" />}
            </div>
          )}
        </div>

        <div className="hd-samples">
          {SAMPLES.map((sm, i) => (
            <button key={i} className={"hd-sample" + (i === qIndex ? " on" : "")} onClick={() => setQIndex(i)}>
              {sm.q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
