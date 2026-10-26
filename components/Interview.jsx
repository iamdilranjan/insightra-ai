/* Persona Interview — the source answers in first person. */
export default function Interview({ data }) {
  if (!data) return null;
  const { persona = {}, intro, qa = [] } = data;

  return (
    <div className="iv">
      <div className="iv-head">
        <span className="iv-ava">{persona.initial || "D"}</span>
        <div className="iv-id">
          <span className="iv-name">{persona.name || "The Document"}</span>
          {persona.role && <span className="iv-role">{persona.role}</span>}
        </div>
        <span className="iv-live"><i className="ti ti-microphone" /> Interview</span>
      </div>

      {intro && <p className="iv-intro">“{intro}”</p>}

      <div className="iv-qa">
        {qa.map((t, i) => (
          <div className="iv-turn" key={i}>
            <div className="iv-q"><span className="iv-q-tag">Q</span>{t.q}</div>
            <div className="iv-a">
              <span className="iv-a-ava">{persona.initial || "D"}</span>
              <p>{t.a}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
