"use client";

import { useEffect, useState } from "react";

const L0 = "Chat with your documents.";
const L1A = "Watch the agent ";
const L1B = "think.";
const TOTAL = L0.length + L1A.length + L1B.length;

export default function HeroHeadline() {
  const [n, setN] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setN(TOTAL);
      return;
    }
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= TOTAL) clearInterval(id);
    }, 42);
    return () => clearInterval(id);
  }, []);

  const t0 = Math.min(n, L0.length);
  const rem = Math.max(0, n - L0.length);
  const t1a = Math.min(rem, L1A.length);
  const t1b = Math.min(Math.max(0, rem - L1A.length), L1B.length);
  const onLine1 = n >= L0.length;
  const done = n >= TOTAL;

  return (
    <h1 className="lp-typed">
      <span className="lp-typed-line">
        {L0.slice(0, t0)}
        {!onLine1 && <span className="lp-caret" />}
      </span>
      <span className="lp-typed-line">
        {L1A.slice(0, t1a)}
        <span className="lp-typed-accent">{L1B.slice(0, t1b)}</span>
        {onLine1 && <span className={"lp-caret" + (done ? " done" : "")} />}
      </span>
    </h1>
  );
}
