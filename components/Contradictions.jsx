/* Contradiction detector — where the sources disagree. */
export default function Contradictions({ data }) {
  if (!data) return null;
  const { items = [], agreements = [] } = data;

  return (
    <div className="cd">
      {data.title && <h2 className="cd-title">{data.title}</h2>}

      {items.length === 0 ? (
        <div className="cd-none"><i className="ti ti-circle-check" /> No clear contradictions found — the sources broadly agree.</div>
      ) : (
        <div className="cd-list">
          {items.map((it, i) => (
            <div className={"cd-item sev-" + (it.severity || "medium")} key={i}>
              <div className="cd-item-head">
                <span className="cd-topic">{it.topic}</span>
                <span className={"cd-sev sev-" + (it.severity || "medium")}>{it.severity || "medium"}</span>
              </div>
              <div className="cd-claims">
                <div className="cd-claim a">
                  <span className="cd-src"><i className="ti ti-file-text" /> {it.source_a || "Source A"}</span>
                  <p>{it.claim_a}</p>
                </div>
                <span className="cd-vs">vs</span>
                <div className="cd-claim b">
                  <span className="cd-src"><i className="ti ti-file-text" /> {it.source_b || "Source B"}</span>
                  <p>{it.claim_b}</p>
                </div>
              </div>
              {it.note && <div className="cd-note"><i className="ti ti-bulb" /> {it.note}</div>}
            </div>
          ))}
        </div>
      )}

      {agreements.length > 0 && (
        <div className="cd-agree">
          <h3><i className="ti ti-arrows-join" /> Where they agree</h3>
          <ul>{agreements.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
