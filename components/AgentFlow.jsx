/* Animated agent pipeline diagram for the landing "how it works" section.
   HTML/CSS driven so Tabler icons render crisply; connectors carry a
   flowing pulse and an SVG loop-back arc shows the self-correction retry. */

const STAGES = [
  { icon: "ti-route", title: "Route", sub: "Pick the source", tone: "info" },
  { icon: "ti-search", title: "Retrieve", sub: "Hybrid search", tone: "primary" },
  { icon: "ti-checklist", title: "Grade", sub: "Score chunks", tone: "secondary" },
  { icon: "ti-message-2", title: "Generate", sub: "Cited answer", tone: "success" },
  { icon: "ti-shield-check", title: "Reflect", sub: "Grounded?", tone: "purple" },
];

const TONE = { info: "--info", primary: "--primary", secondary: "--secondary", success: "--success", purple: "--purple" };

export default function AgentFlow() {
  return (
    <div className="af">
      <div className="af-row">
        {STAGES.map((s, i) => (
          <div className="af-item" key={s.title}>
            <div className="af-node" style={{ "--tone": `var(${TONE[s.tone]})`, "--i": i }}>
              <span className="af-ring"><i className={"ti " + s.icon} /></span>
              <span className="af-label">{s.title}</span>
              <span className="af-sub">{s.sub}</span>
            </div>
            {i < STAGES.length - 1 && (
              <div className="af-conn" style={{ "--i": i }}><span className="af-pulse" /></div>
            )}
          </div>
        ))}
      </div>

      {/* loop-back: reflect -> route */}
      <div className="af-loop">
        <svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker id="afArrow" markerWidth="9" markerHeight="9" refX="6" refY="4.5" orient="auto">
              <path d="M0,0 L9,4.5 L0,9 Z" fill="var(--primary)" />
            </marker>
          </defs>
          <path className="af-loop-path" d="M905,4 C905,52 95,52 95,10" fill="none"
            stroke="var(--primary)" strokeWidth="2" strokeDasharray="6 6" markerEnd="url(#afArrow)" />
        </svg>
        <span className="af-loop-label"><i className="ti ti-refresh" /> self-correct &amp; retry until grounded</span>
      </div>
    </div>
  );
}
