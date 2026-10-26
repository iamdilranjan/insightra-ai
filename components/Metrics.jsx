"use client";
import { useEffect, useRef, useState } from "react";

const STATS = [
  { to: 7, suffix: "", label: "step agent loop" },
  { to: 6, suffix: "", label: "studio tools" },
  { to: 100, suffix: "%", label: "grounded & cited" },
  { to: 768, suffix: "d", label: "vector search" },
];

function Stat({ to, suffix, label, run }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf;
    let start = null;
    const dur = 1300;
    const tick = (ts) => {
      if (start === null) start = ts;
      const p = Math.min(1, (ts - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(eased * to));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to]);
  return (
    <div className="bp-metric">
      <div className="bp-metric-num">{n}{suffix}</div>
      <div className="bp-metric-label">{label}</div>
    </div>
  );
}

export default function Metrics() {
  const ref = useRef(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) { setRun(true); io.disconnect(); } },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="bp-metrics" ref={ref}>
      {STATS.map((s) => <Stat key={s.label} {...s} run={run} />)}
    </div>
  );
}
