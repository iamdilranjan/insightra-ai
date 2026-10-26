"use client";
import { useState } from "react";

/* Knowledge graph — entities + relationships, laid out on a ring (SVG, no deps). */
const TYPE_COLOR = {
  person: "#3f74c9", org: "#cf6a4e", concept: "#8b5cc4", place: "#2f8f74",
  product: "#c08a2e", metric: "#cf5b89", other: "#6a675f",
};

export default function KnowledgeGraph({ data }) {
  const [active, setActive] = useState(null);
  if (!data) return null;
  const nodes = data.nodes || [];
  const edges = data.edges || [];
  if (!nodes.length) return <div className="nb-artifact-text"><p>No entities found.</p></div>;

  const W = 820, H = 540, cx = W / 2, cy = H / 2;
  const R = Math.min(220, 130 + nodes.length * 6);

  // degree → node size
  const deg = {};
  edges.forEach((e) => { deg[e.from] = (deg[e.from] || 0) + 1; deg[e.to] = (deg[e.to] || 0) + 1; });

  // deterministic ring layout
  const pos = {};
  nodes.forEach((n, i) => {
    const a = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
    pos[n.id] = { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), a };
  });

  const connected = (id) => active && (active === id || edges.some((e) => (e.from === active && e.to === id) || (e.to === active && e.from === id)));

  return (
    <div className="kg">
      <div className="kg-legend">
        {[...new Set(nodes.map((n) => n.type))].map((t) => (
          <span key={t} className="kg-leg"><span className="kg-dot" style={{ background: TYPE_COLOR[t] || TYPE_COLOR.other }} />{t}</span>
        ))}
      </div>
      <div className="kg-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} className="kg-svg">
          {edges.map((e, i) => {
            const p = pos[e.from], q = pos[e.to];
            if (!p || !q) return null;
            const dim = active && !(e.from === active || e.to === active);
            return (
              <g key={i} className={"kg-edge" + (dim ? " dim" : "")}>
                <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
                {e.label && !dim && (
                  <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2} className="kg-edge-label">{e.label}</text>
                )}
              </g>
            );
          })}
          {nodes.map((n) => {
            const p = pos[n.id];
            const r = 7 + Math.min(9, (deg[n.id] || 0) * 2);
            const color = TYPE_COLOR[n.type] || TYPE_COLOR.other;
            const right = p.x >= cx;
            const dim = active && !connected(n.id);
            return (
              <g key={n.id} className={"kg-node" + (dim ? " dim" : "") + (active === n.id ? " on" : "")}
                 onMouseEnter={() => setActive(n.id)} onMouseLeave={() => setActive(null)}>
                <circle cx={p.x} cy={p.y} r={r} fill={color} />
                <text x={p.x + (right ? r + 6 : -(r + 6))} y={p.y + 4} textAnchor={right ? "start" : "end"} className="kg-label">{n.label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="kg-hint">{nodes.length} entities · {edges.length} relationships · hover a node to focus</p>
    </div>
  );
}
