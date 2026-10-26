"use client";

/* Poster-style infographic — a titled, multi-section visual built from the
   document. The model picks which section types fit; each renders as its own
   styled block (steps flow / feature cards / comparison / definitions /
   checklist / Q&A). Not a fixed template. */

const ACCENTS = ["#6366F1", "#2F80ED", "#0E9384", "#8B5CF6", "#F59E0B", "#1ABE17", "#DD2590"];

const ICON_MAP = {
  speed: "ti-bolt", performance: "ti-gauge", fast: "ti-bolt", security: "ti-shield-lock", shield: "ti-shield",
  reliability: "ti-shield-check", availability: "ti-heartbeat", scalability: "ti-arrows-maximize", scale: "ti-arrows-maximize",
  cost: "ti-coin", money: "ti-cash", server: "ti-server", servers: "ti-server-2", database: "ti-database", db: "ti-database",
  cloud: "ti-cloud", network: "ti-network", users: "ti-users", user: "ti-user", chart: "ti-chart-line", growth: "ti-trending-up",
  analytics: "ti-chart-histogram", settings: "ti-settings", maintenance: "ti-tool", clock: "ti-clock", time: "ti-clock",
  check: "ti-circle-check", api: "ti-plug", code: "ti-code", lock: "ti-lock", global: "ti-world", traffic: "ti-route",
  balance: "ti-scale", warning: "ti-alert-triangle", error: "ti-alert-circle", star: "ti-star", target: "ti-target",
  key: "ti-key", data: "ti-database", storage: "ti-database", cache: "ti-bolt", flow: "ti-arrows-right", process: "ti-list-check",
  document: "ti-file-text", idea: "ti-bulb", team: "ti-users-group", money2: "ti-currency-dollar",
};
const iconFor = (kw, i) => ICON_MAP[(kw || "").toLowerCase().trim()] || ["ti-point-filled", "ti-square-rounded", "ti-circle", "ti-hexagon"][i % 4];

function Section({ s, acc, num }) {
  const items = s.items || [];
  return (
    <section className="pg-sec" style={{ "--acc": acc }}>
      {s.heading && <div className="pg-sec-head"><span className="pg-sec-num">{num}</span>{s.heading}</div>}

      {s.type === "steps" && (
        <div className="pg-steps">
          {items.map((it, k) => (
            <div className="pg-step" key={k}>
              <span className="pg-step-num">{k + 1}</span>
              <span className="pg-step-t">{it.title}</span>
              {it.text && <span className="pg-step-x">{it.text}</span>}
            </div>
          ))}
        </div>
      )}

      {s.type === "cards" && (
        <div className="pg-cards">
          {items.map((it, k) => (
            <div className="pg-card" key={k}>
              <span className="pg-card-ic"><i className={"ti " + iconFor(it.icon, k)} /></span>
              <span className="pg-card-t">{it.title}</span>
              {it.text && <span className="pg-card-x">{it.text}</span>}
            </div>
          ))}
        </div>
      )}

      {s.type === "compare" && (
        <div className="pg-compare">
          {[s.left, s.right].map((c, k) =>
            c ? (
              <div className={"pg-cmp" + (k ? " r" : " l")} key={k}>
                <div className="pg-cmp-t">{c.title}</div>
                <ul>{(c.points || []).map((p, j) => <li key={j}>{p}</li>)}</ul>
              </div>
            ) : null
          )}
        </div>
      )}

      {s.type === "list" && (
        <div className="pg-deflist">
          {items.map((it, k) => (
            <div className="pg-def" key={k}>
              <span className="pg-def-ic"><i className={"ti " + iconFor(it.icon, k)} /></span>
              <div><span className="pg-def-t">{it.title}</span>{it.text && <span className="pg-def-x"> — {it.text}</span>}</div>
            </div>
          ))}
        </div>
      )}

      {s.type === "checklist" && (
        <div className="pg-check">
          {items.map((t, k) => <div className="pg-check-i" key={k}><i className="ti ti-circle-check-filled" />{typeof t === "string" ? t : t.text}</div>)}
        </div>
      )}

      {s.type === "qa" && (
        <div className="pg-qa">
          {items.map((it, k) => <div className="pg-qa-i" key={k}><div className="pg-qa-q">{it.q}</div><div className="pg-qa-a">{it.a}</div></div>)}
        </div>
      )}
    </section>
  );
}

export default function Infographic({ data }) {
  const sections = data.sections || [];
  return (
    <div className="pg">
      <div className="pg-head">
        <h1 className="pg-title">{data.title}</h1>
        {data.subtitle && <div className="pg-subtitle">{data.subtitle}</div>}
        {data.intro && <p className="pg-intro">{data.intro}</p>}
      </div>
      {sections.map((s, i) => <Section key={i} s={s} acc={ACCENTS[i % ACCENTS.length]} num={i + 1} />)}
    </div>
  );
}
