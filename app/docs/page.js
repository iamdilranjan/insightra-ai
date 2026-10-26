"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";

const NAV = [
  { id: "intro", label: "Introduction" },
  { id: "quickstart", label: "Quickstart" },
  { id: "sources", label: "Sources" },
  { id: "chat", label: "Chat & grounding" },
  { id: "studio", label: "Studio tools" },
  { id: "library", label: "Generated library" },
  { id: "sharing", label: "Sharing" },
  { id: "models", label: "Models & API keys" },
  { id: "faq", label: "FAQ" },
];

const STUDIO = [
  ["ti-sitemap", "Mind Map", "A multi-level, expandable map of every concept."],
  ["ti-cards", "Flashcards", "Auto-built study decks — flip, review, export."],
  ["ti-list-check", "Quiz", "10+ scored multiple-choice questions."],
  ["ti-chart-donut", "Infographic", "A poster-style visual summary."],
  ["ti-report", "Report", "A structured analyst brief."],
  ["ti-bulb", "Key Insights", "Top takeaways, rated by impact."],
  ["ti-headphones", "Audio Overview", "A two-host podcast recap."],
  ["ti-arrows-diff", "Compare", "Two documents side by side."],
  ["ti-scale", "Contradictions", "Where your sources disagree — inline in chat."],
  ["ti-messages", "Debate", "Two agents argue, then a verdict — inline."],
  ["ti-affiliate", "Knowledge Graph", "Entities and how they connect — inline."],
  ["ti-microphone", "Interview", "Interview your source in first person — inline."],
  ["ti-mood-smile", "Comic", "Turn a document into a storyboard."],
];

const FAQ = [
  ["Do I need an API key?", "To generate live answers and Studio artifacts you add your own Anthropic, Groq or Gemini key in Settings. Retrieval and the interface work without one."],
  ["Where is my data stored?", "Your documents are chunked and embedded into your own Supabase-backed store, scoped to your account. Nothing is shared unless you create a share link."],
  ["What file types are supported?", "PDF, DOCX, TXT, CSV and Markdown, plus website and YouTube links."],
  ["How are answers grounded?", "Every answer runs a hybrid retrieval (semantic + keyword with rank fusion) over your selected sources, and each claim links back to the passage it came from."],
];

export default function Docs() {
  const [active, setActive] = useState("intro");

  useEffect(() => {
    const secs = NAV.map((n) => document.getElementById(n.id)).filter(Boolean);
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      let cur = secs[0]?.id;
      for (const s of secs) { if (s.getBoundingClientRect().top < 140) cur = s.id; }
      if (cur) setActive(cur);
    };
    onScroll();
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => document.removeEventListener("scroll", onScroll, { capture: true });
  }, []);

  return (
    <div className="dp-page">
      <header className="dp-topbar">
        <Link href="/" className="dp-brand">
          <span className="dp-logo"><Logo /></span>
          <span className="dp-wordmark">Insight<span>ra</span></span>
          <span className="dp-docs-tag">Docs</span>
        </Link>
        <Link href="/home" className="dp-cta">Open app <i className="ti ti-arrow-right" /></Link>
      </header>

      <div className="dp-body">
        <aside className="dp-nav">
          <div className="dp-nav-label">Documentation</div>
          {NAV.map((n) => (
            <a key={n.id} href={"#" + n.id} className={"dp-nav-link" + (active === n.id ? " active" : "")}>{n.label}</a>
          ))}
        </aside>

        <main className="dp-content">
          <section id="intro" className="dp-sec">
            <span className="dp-eyebrow">Documentation</span>
            <h1>Insightra</h1>
            <p className="dp-lead">Chat with your documents and get grounded, cited answers. Insightra is an agentic RAG workspace — it routes your question, retrieves and grades its own sources, self-corrects, and answers with citations you can trust — then turns those sources into study and analysis tools.</p>
            <div className="dp-callout"><i className="ti ti-bulb" /> New here? Jump to the <a href="#quickstart">Quickstart</a> — you can be asking questions in under a minute.</div>
          </section>

          <section id="quickstart" className="dp-sec">
            <h2>Quickstart</h2>
            <ol className="dp-steps">
              <li><b>Create a notebook.</b> From the dashboard, click <em>Create new notebook</em> (or start from a template).</li>
              <li><b>Add sources.</b> Click <em>Add source</em> and upload a file or paste a website / YouTube link. Insightra reads and indexes it.</li>
              <li><b>Ask.</b> Type a question in the composer. Watch the agent think, then read the answer with inline citations.</li>
              <li><b>Create.</b> Use the <em>Create</em> button to turn your sources into a mind map, quiz, report, debate and more.</li>
            </ol>
          </section>

          <section id="sources" className="dp-sec">
            <h2>Sources</h2>
            <p>Sources are the documents an answer is grounded in. Add them from the left panel or the composer.</p>
            <ul className="dp-list">
              <li><b>Upload</b> — PDF, DOCX, TXT, CSV, Markdown. Drag-and-drop works too.</li>
              <li><b>Links</b> — paste a website (the whole site is crawled) or a YouTube URL (transcript pulled).</li>
              <li><b>Tick / untick</b> — each source has a checkbox. Only ticked sources are searched, so you can focus an answer on exactly the documents you want.</li>
            </ul>
            <div className="dp-callout"><i className="ti ti-shield-check" /> The composer always shows how many sources are grounding your answers.</div>
          </section>

          <section id="chat" className="dp-sec">
            <h2>Chat &amp; grounding</h2>
            <p>Every question runs a full agentic cycle: <b>route → rewrite → retrieve → grade → compress → generate → reflect</b>. You can watch the reasoning trace inline and expand it any time.</p>
            <ul className="dp-list">
              <li><b>Citations</b> — click any <span className="dp-chip">[1]</span> to see the exact passage it came from.</li>
              <li><b>Trust layer</b> — each answer shows a grounding badge: <span className="dp-badge high">High</span> <span className="dp-badge med">Partial</span> <span className="dp-badge low">Low</span>, based on how many sources back it.</li>
              <li><b>Highlight-to-ask</b> — select any text in an answer and click <em>Explain this</em> to dig deeper.</li>
              <li><b>Model picker</b> — switch the model per-notebook right from the composer.</li>
            </ul>
          </section>

          <section id="studio" className="dp-sec">
            <h2>Studio tools</h2>
            <p>One click turns your sources into something you can use. Analytical tools render right inside the chat; visual ones open in a focused view. Everything is generated from your files.</p>
            <div className="dp-grid">
              {STUDIO.map(([icon, name, desc]) => (
                <div className="dp-tool" key={name}>
                  <span className="dp-tool-ic"><i className={"ti " + icon} /></span>
                  <div><b>{name}</b><span>{desc}</span></div>
                </div>
              ))}
            </div>
            <p style={{ marginTop: 18 }}><b>Explain as…</b> From the composer <em>Create</em> menu you can also re-explain your sources like you're 5, as a tweet thread, as memes, or as a rap.</p>
          </section>

          <section id="library" className="dp-sec">
            <h2>Generated library</h2>
            <p>Everything you generate is saved to the <b>Generated</b> list in the sidebar — tagged with the sources it came from. Add a new document, generate more, and it all stacks up. Click any item to reopen it instantly (no regeneration), or remove it.</p>
          </section>

          <section id="sharing" className="dp-sec">
            <h2>Sharing</h2>
            <p>Click <em>Share</em> in a notebook to create a read-only link. Anyone with the link can view the conversation and its sources — no sign-in needed. Stop sharing at any time to revoke the link.</p>
          </section>

          <section id="models" className="dp-sec">
            <h2>Models &amp; API keys</h2>
            <p>Insightra is multi-provider. Add your key in <Link href="/settings">Settings</Link> and pick a model per notebook.</p>
            <ul className="dp-list">
              <li><b>Anthropic</b> — Claude Opus / Sonnet / Haiku.</li>
              <li><b>Groq</b> — Llama 3.3 70B, very fast.</li>
              <li><b>Google</b> — Gemini 2.0 Flash (also used for embeddings).</li>
            </ul>
            <div className="dp-callout"><i className="ti ti-key" /> Your keys are stored against your account and used only to serve your requests.</div>
          </section>

          <section id="faq" className="dp-sec">
            <h2>FAQ</h2>
            <div className="dp-faq">
              {FAQ.map(([q, a]) => (
                <details className="dp-faq-item" key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
            <div className="dp-final">
              <h3>Ready to try it?</h3>
              <Link href="/home" className="dp-cta lg">Open Insightra <i className="ti ti-arrow-right" /></Link>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
