/* Comic / storyboard — key story of the document as panels. */
const HUES = ["#eaf1fb", "#e9f4f0", "#faf2e3", "#fbeef1", "#f4ecfb", "#fdeee9"];

export default function Comic({ data }) {
  if (!data) return null;
  const { panels = [] } = data;

  return (
    <div className="cmc">
      {data.title && <h2 className="cmc-title">{data.title}</h2>}
      <div className="cmc-grid">
        {panels.map((p, i) => (
          <figure className="cmc-panel" key={i} style={{ "--hue": HUES[i % HUES.length] }}>
            <div className="cmc-art">
              <span className="cmc-num">{i + 1}</span>
              <p className="cmc-scene">{p.scene}</p>
              {p.dialogue && <span className="cmc-bubble">{p.dialogue}</span>}
            </div>
            {p.caption && <figcaption className="cmc-cap">{p.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </div>
  );
}
