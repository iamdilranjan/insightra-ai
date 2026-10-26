/* Debate mode — two agents argue the question, then a verdict. */
export default function Debate({ data }) {
  if (!data) return null;
  const { question, pro = { turns: [] }, con = { turns: [] }, verdict } = data;
  const rounds = Math.max(pro.turns?.length || 0, con.turns?.length || 0);

  return (
    <div className="dbt">
      {question && (
        <div className="dbt-q"><span className="dbt-q-tag">Motion</span><h2>{question}</h2></div>
      )}

      <div className="dbt-cols">
        <div className="dbt-side pro">
          <div className="dbt-side-head"><span className="dbt-ava"><i className="ti ti-thumb-up" /></span>{pro.name || "Advocate"}</div>
        </div>
        <div className="dbt-side con">
          <div className="dbt-side-head"><span className="dbt-ava"><i className="ti ti-thumb-down" /></span>{con.name || "Skeptic"}</div>
        </div>
      </div>

      <div className="dbt-rounds">
        {Array.from({ length: rounds }).map((_, i) => (
          <div className="dbt-round" key={i}>
            <div className="dbt-bubble pro">{pro.turns?.[i] ? pro.turns[i] : ""}</div>
            <div className="dbt-bubble con">{con.turns?.[i] ? con.turns[i] : ""}</div>
          </div>
        ))}
      </div>

      {verdict && (
        <div className="dbt-verdict">
          <span className="dbt-verdict-tag"><i className="ti ti-gavel" /> Verdict</span>
          <p>{verdict}</p>
        </div>
      )}
    </div>
  );
}
