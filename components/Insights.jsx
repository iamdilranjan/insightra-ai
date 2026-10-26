"use client";

const ACCENTS = ["#6366F1", "#2F80ED", "#0E9384", "#8B5CF6", "#F59E0B", "#DD2590"];
const IMPACT = { high: { label: "High impact", cls: "high" }, medium: { label: "Medium", cls: "med" }, low: { label: "Low", cls: "low" } };

export default function Insights({ data }) {
  const items = data.items || [];
  return (
    <div className="ins">
      {items.map((it, i) => {
        const acc = ACCENTS[i % ACCENTS.length];
        const imp = IMPACT[it.impact];
        return (
          <div className="ins-card" key={i} style={{ "--acc": acc }}>
            <span className="ins-ic"><i className={"ti " + (it.icon || "ti-bulb")} /></span>
            <div className="ins-body">
              <div className="ins-top">
                <span className="ins-t">{it.title}</span>
                {imp && <span className={"ins-impact " + imp.cls}>{imp.label}</span>}
              </div>
              {it.detail && <div className="ins-x">{it.detail}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
