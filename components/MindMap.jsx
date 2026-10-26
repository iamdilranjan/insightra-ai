"use client";

import { useMemo, useState } from "react";

/* Advanced multi-level mind map. Root → branches → children → … (any depth).
   Every node with children is click-to-expand/collapse. HTML nodes over an
   SVG connector layer so text wraps and nothing overlaps. */

const TONE_HEX = { info: "#2F80ED", success: "#1ABE17", danger: "#EF1E1E", secondary: "#F59E0B", purple: "#8B5CF6", teal: "#0E9384", primary: "#6366F1" };
const CYCLE = ["info", "success", "secondary", "purple", "teal", "danger"];

const COLW = 250, ROW = 58, NODEW = 210, PAD = 24;

const normalize = (n) => (typeof n === "string" ? { label: n, children: [] } : { label: n.label || "", children: (n.children || []).map(normalize) });

export default function MindMap({ data }) {
  const tree = useMemo(() => ({ label: data.root || "Overview", children: (data.branches || []).map(normalize) }), [data]);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const toggle = (path) => setCollapsed((prev) => { const s = new Set(prev); s.has(path) ? s.delete(path) : s.add(path); return s; });

  // ---- tidy layout ----
  const { nodes, edges, width, height } = useMemo(() => {
    const nodes = [];
    const edges = [];
    let leafRow = 0;
    let maxDepth = 0;

    const walk = (node, depth, path, tone) => {
      maxDepth = Math.max(maxDepth, depth);
      const isCollapsed = collapsed.has(path);
      const kids = isCollapsed ? [] : node.children;
      let rowY;
      if (!kids.length) {
        rowY = leafRow;
        leafRow += 1;
      } else {
        const childYs = kids.map((c, i) => {
          const childTone = depth === 0 ? CYCLE[i % CYCLE.length] : tone;
          return walk(c, depth + 1, `${path}-${i}`, childTone);
        });
        rowY = (childYs[0] + childYs[childYs.length - 1]) / 2;
      }
      const cy = PAD + rowY * ROW + ROW / 2;
      nodes.push({ path, label: node.label, depth, cy, tone, hasChildren: node.children.length > 0, collapsed: isCollapsed });
      if (kids.length) node.children.forEach((_, i) => edges.push({ from: path, to: `${path}-${i}` }));
      return rowY;
    };
    walk(tree, 0, "r", "primary");

    const pos = Object.fromEntries(nodes.map((n) => [n.path, n]));
    const xOf = (d) => PAD + d * COLW;
    return {
      nodes,
      edges: edges.map((e) => ({ f: pos[e.from], t: pos[e.to] })).filter((e) => e.f && e.t),
      width: PAD * 2 + maxDepth * COLW + NODEW,
      height: PAD * 2 + Math.max(leafRow, 1) * ROW,
      xOf,
    };
  }, [tree, collapsed]);

  const xOf = (d) => PAD + d * COLW;

  return (
    <div className="mm" style={{ width, height, minWidth: width }}>
      <svg className="mm-svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {edges.map((e, i) => {
          const x1 = xOf(e.f.depth) + NODEW, y1 = e.f.cy, x2 = xOf(e.t.depth), y2 = e.t.cy;
          const mx = (x1 + x2) / 2;
          const color = TONE_HEX[e.t.tone] || TONE_HEX.info;
          return <path key={i} d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} stroke={color} strokeWidth={e.t.depth <= 1 ? 2.5 : 1.5} fill="none" opacity="0.5" />;
        })}
      </svg>

      {nodes.map((n) => {
        const hex = TONE_HEX[n.tone] || TONE_HEX.info;
        const cls = n.depth === 0 ? "mm-root" : n.depth === 1 ? "mm-branch" : "mm-sub";
        const style = { left: xOf(n.depth), top: n.cy, width: NODEW };
        if (n.depth === 1) style.background = hex;
        if (n.depth >= 2) style.borderColor = hex;
        return (
          <div
            key={n.path}
            className={"mm-node " + cls}
            style={style}
            onClick={n.hasChildren ? () => toggle(n.path) : undefined}
            title={n.hasChildren ? "Expand / collapse" : undefined}
          >
            <span className="mm-label">{n.label}</span>
            {n.hasChildren && <i className={"ti mm-toggle " + (n.collapsed ? "ti-plus" : "ti-minus")} />}
          </div>
        );
      })}
    </div>
  );
}
