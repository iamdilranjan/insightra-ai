"use client";
import { useState, useEffect } from "react";

/* Live animated agent loop — the signature of the product.
   Nodes sit on a ring; a comet orbits the path while the active
   stage lights up in sequence (route → … → reflect → loop). */

const NODES = [
  { icon: "ti-route", title: "Route", sub: "pick source" },
  { icon: "ti-wand", title: "Rewrite", sub: "search query" },
  { icon: "ti-search", title: "Retrieve", sub: "hybrid + RRF" },
  { icon: "ti-checklist", title: "Grade", sub: "score chunks" },
  { icon: "ti-message-2", title: "Generate", sub: "cited answer" },
  { icon: "ti-shield-check", title: "Reflect", sub: "grounded?" },
];

export default function HeroOrbit() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setActive((a) => (a + 1) % NODES.length), 1050);
    return () => clearInterval(id);
  }, []);

  const cur = NODES[active];

  return (
    <div className="ho" role="img" aria-label="Agentic RAG reasoning loop">
      {/* orbit path */}
      <svg className="ho-track" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <circle cx="50" cy="50" r="47" />
      </svg>

      {/* revolving comet */}
      <div className="ho-orbit" aria-hidden="true"><span className="ho-comet" /></div>

      {/* center core reflects the active step */}
      <div className="ho-core">
        <span className="ho-core-mark"><i className="ti ti-sparkles" /></span>
        <span className="ho-core-title" key={cur.title}>{cur.title}</span>
        <span className="ho-core-sub">{cur.sub}</span>
      </div>

      {/* stage nodes on the ring */}
      {NODES.map((n, i) => (
        <div
          className={"ho-node" + (i === active ? " on" : "")}
          style={{ "--a": i * (360 / NODES.length) + "deg" }}
          key={n.title}
        >
          <span className="ho-ic"><i className={"ti " + n.icon} /></span>
          <span className="ho-lb">{n.title}</span>
        </div>
      ))}
    </div>
  );
}
