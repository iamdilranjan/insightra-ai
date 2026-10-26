import Link from "next/link";
import { query } from "@/lib/db";
import ShareComments from "@/components/ShareComments";
import Logo from "@/components/Logo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function loadShared(token) {
  try {
    const { rows } = await query("select id, title from notebooks where share_id = $1", [token]);
    if (!rows.length) return null;
    const nb = rows[0];
    const [{ rows: msgs }, { rows: docs }] = await Promise.all([
      query("select role, content, sources from messages where notebook_id = $1 order by created_at", [nb.id]),
      query("select name, type from documents where notebook_id = $1 order by created_at", [nb.id]),
    ]);
    return { nb, msgs, docs };
  } catch {
    return null;
  }
}

const ICON = { pdf: "ti-file-type-pdf", docx: "ti-file-type-docx", txt: "ti-file-text", csv: "ti-file-type-csv", md: "ti-markdown", url: "ti-world" };

export default async function SharePage({ params }) {
  const data = await loadShared(params.token);

  if (!data) {
    return (
      <div className="sh sh-empty-page">
        <div className="sh-emptybox">
          <span className="sh-emptymark"><i className="ti ti-link-off" /></span>
          <h1>Link not found</h1>
          <p>This shared notebook doesn’t exist or sharing was turned off.</p>
          <Link href="/" className="sh-cta">Go to Insightra</Link>
        </div>
      </div>
    );
  }

  const { nb, msgs, docs } = data;

  return (
    <div className="sh">
      <header className="sh-nav">
        <a href="/" className="sh-brand">
          <span className="sh-brand-mark"><Logo /></span>
          <span className="sh-brand-text">Insight<span>ra</span></span>
        </a>
        <span className="sh-ro"><i className="ti ti-eye" /> Shared · read-only</span>
        <Link href="/home" className="sh-cta">Try it free</Link>
      </header>

      <main className="sh-main">
        <h1 className="sh-title">{nb.title || "Untitled notebook"}</h1>

        {docs.length > 0 && (
          <div className="sh-sources">
            {docs.map((d, i) => (
              <span className="sh-src" key={i}>
                <i className={"ti " + (ICON[d.type] || "ti-file-text")} /> {d.name}
              </span>
            ))}
          </div>
        )}

        {msgs.length === 0 ? (
          <div className="sh-noconvo"><i className="ti ti-message-off" /><p>This notebook has no conversation yet.</p></div>
        ) : (
          <div className="sh-thread">
            {msgs.map((m, i) => (
              <div className={"sh-msg " + m.role} key={i}>
                <div className="sh-avatar"><i className={"ti " + (m.role === "user" ? "ti-user" : "ti-sparkles")} /></div>
                <div className="sh-msgbody">
                  <div className="sh-msgrole">{m.role === "user" ? "Question" : "Insightra"}</div>
                  <div className="nb-msg-text" dangerouslySetInnerHTML={{ __html: m.content || "" }} />
                  {Array.isArray(m.sources) && m.sources.length > 0 && (
                    <div className="sh-msgsources">
                      <span className="sh-msgsources-label">Sources</span>
                      {m.sources.map((s, j) => (
                        <span className="sh-msgsource" key={j}><span className="num">[{s.n}]</span> {s.label}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <ShareComments token={params.token} />
      </main>

      <footer className="sh-footer">
        <span>Shared from Insightra — a showcase by LedgerLabs</span>
        <Link href="/home">Create your own →</Link>
      </footer>
    </div>
  );
}
