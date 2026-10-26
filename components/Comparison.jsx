/* Side-by-side comparison of two documents. */
export default function Comparison({ data }) {
  if (!data) return null;
  const { a_label = "Document A", b_label = "Document B", rows = [], shared = [], only_a = [], only_b = [] } = data;

  return (
    <div className="cmp">
      {data.title && <h2 className="cmp-title">{data.title}</h2>}

      <div className="cmp-table">
        <div className="cmp-head">
          <span className="cmp-aspect-h">Aspect</span>
          <span className="cmp-a-h"><i className="ti ti-file-text" /> {a_label}</span>
          <span className="cmp-b-h"><i className="ti ti-file-text" /> {b_label}</span>
        </div>
        {rows.map((r, i) => (
          <div className="cmp-row" key={i}>
            <span className="cmp-aspect">{r.aspect}</span>
            <span className="cmp-a">{r.a}</span>
            <span className="cmp-b">{r.b}</span>
          </div>
        ))}
      </div>

      <div className="cmp-lists">
        {shared.length > 0 && (
          <div className="cmp-list shared">
            <h3><i className="ti ti-arrows-join" /> Shared</h3>
            <ul>{shared.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        )}
        {only_a.length > 0 && (
          <div className="cmp-list a">
            <h3><i className="ti ti-circle-letter-a" /> Only in {a_label}</h3>
            <ul>{only_a.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        )}
        {only_b.length > 0 && (
          <div className="cmp-list b">
            <h3><i className="ti ti-circle-letter-b" /> Only in {b_label}</h3>
            <ul>{only_b.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        )}
      </div>
    </div>
  );
}
