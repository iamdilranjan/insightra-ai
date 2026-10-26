import Link from "next/link";
import AgentFlow from "@/components/AgentFlow";
import ScrollReveal from "@/components/ScrollReveal";
import HeroType from "@/components/HeroType";
import Metrics from "@/components/Metrics";
import Logo from "@/components/Logo";

const FEATURES = [
  { icon: "ti-messages", title: "Grounded Answers", text: "Every claim cites the source document." },
  { icon: "ti-route", title: "Agentic Reasoning", text: "Routes, retrieves, grades and self-corrects." },
  { icon: "ti-layout-grid", title: "Studio Tools", text: "Mind maps, quizzes, infographics & briefs." },
];

const STUDIO = [
  { icon: "ti-sitemap", name: "Mind Map", desc: "A multi-level, expandable map of every concept — click to drill down, download as PNG.", acc: "#6366F1" },
  { icon: "ti-cards", name: "Flashcards", desc: "Auto-built study decks straight from your files. Flip, review and export.", acc: "#0EA5E9" },
  { icon: "ti-help-circle", name: "Quiz", desc: "10+ questions with interactive scoring and instant right/wrong feedback.", acc: "#10B981" },
  { icon: "ti-chart-donut", name: "Infographic", desc: "A poster-style visual summary with sections, stats and comparisons.", acc: "#F59E0B" },
  { icon: "ti-file-analytics", name: "Report", desc: "A structured analyst brief — summary, highlights and deep sections.", acc: "#EF4444" },
  { icon: "ti-bulb", name: "Key Insights", desc: "The real signal pulled out, each rated by impact.", acc: "#8B5CF6" },
];

const CONCEPTS = [
  { icon: "ti-wand", t: "Query Rewriting", d: "Rephrases your question into an optimal retrieval query." },
  { icon: "ti-arrows-shuffle", t: "Hybrid Search + RRF", d: "Fuses semantic vectors with keyword search via rank fusion." },
  { icon: "ti-checklist", t: "Relevance Grading", d: "Scores every chunk and drops the noise — CRAG-style." },
  { icon: "ti-arrows-minimize", t: "Contextual Compression", d: "Keeps only the sentences that actually matter." },
  { icon: "ti-quote", t: "Grounded Citations", d: "Every claim links straight back to the source document." },
  { icon: "ti-refresh", t: "Self-Reflection", d: "Checks its own answer and retries until it's grounded." },
];

const FORMATS = ["PDF", "DOCX", "TXT", "CSV", "Markdown", "Pasted text"];

const PLANS = [
  {
    name: "Free", price: "$0", per: "forever", cta: "Get started", href: "/register", highlight: false,
    tagline: "Bring your own API key.",
    features: ["Up to 3 notebooks", "Core Studio: Mind Map, Flashcards, Quiz, Key Insights", "Cited, grounded answers", "Bring your own LLM key", "Community support"],
  },
  {
    name: "Pro", price: "$12", per: "/ month", cta: "Start Pro", href: "/register", highlight: true,
    tagline: "For serious research & study.",
    features: ["Unlimited notebooks", "All 13 Studio tools — Report, Audio, Debate, Knowledge Graph, Interview, Comic & more", "Public share links + comments", "20 MB uploads · higher limits", "Priority processing"],
  },
  {
    name: "Team", price: "$29", per: "/ user · mo", cta: "Contact us", href: "/register", highlight: false,
    tagline: "For teams that decide together.",
    features: ["Everything in Pro", "Shared team workspaces", "Roles & permissions", "SSO + audit log", "Priority support"],
  },
];

const RULER = [50, 100, 150, 200, 250, 300, 350, 400];

export default function Landing() {
  return (
    <div className="bp-page">
      {/* Nav — sticky */}
      <header className="bp-nav">
        <a href="#" className="bp-brand">
          <span className="bp-logo"><Logo /></span>
          <span className="bp-wordmark">Insight<span>ra</span></span>
        </a>
        <nav className="bp-nav-links">
          <a href="#" className="active">Home</a>
          <a href="#studio">Studio</a>
          <a href="#retrieval">Retrieval</a>
          <a href="#pricing">Pricing</a>
          <Link href="/docs">Docs</Link>
        </nav>
        <div className="bp-nav-right">
          <a href="#see" className="bp-nav-demo">Live demo</a>
          <Link href="/home" className="bp-btn-dark">Get Started <i className="ti ti-arrow-right" /></Link>
        </div>
      </header>

      <div className="bp">
        {/* Hero — centered, direct on the canvas (no box) */}
        <section className="bp-hero bp-hero-center">
          <div className="bp-hero-head reveal">
            <h1 className="bp-type">
              <span className="bp-type-serif">Chat with your</span>
              <span className="bp-type-big">documents.</span>
            </h1>
            <p>An agent that routes, retrieves, grades its own sources and self-corrects before it answers — every claim cited back to your files.</p>
            <div className="bp-hero-actions">
              <Link href="/home" className="bp-btn-primary">Start Exploring</Link>
              <a href="#how" className="bp-hero-play"><i className="ti ti-player-play" /> Watch it think</a>
            </div>
            <div className="bp-hero-stats">
              <span><b>7</b> agent steps</span><span className="bp-dot" />
              <span><b>6</b> studio tools</span><span className="bp-dot" />
              <span><b>100%</b> cited</span>
            </div>
          </div>

          <div className="bp-hero-canvas reveal-scale" id="see">
            <HeroType />
          </div>
        </section>

        {/* Feature row */}
        <section className="bp-feats reveal-group" id="features">
          {FEATURES.map((f) => (
            <div className="bp-feat" key={f.title}>
              <span className="bp-feat-ic"><i className={"ti " + f.icon} /></span>
              <div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            </div>
          ))}
        </section>
      </div>

      {/* Metrics — count up on scroll */}
      <section className="bp-metricsband reveal">
        <Metrics />
      </section>

      {/* Built-with marquee */}
      <section className="bp-marquee-wrap reveal">
        <div className="bp-marquee-label">Built with a modern, production stack</div>
        <div className="bp-marquee">
          <div className="bp-marquee-track">
            {["Next.js", "LangGraph", "Supabase", "pgvector", "Claude", "Postgres", "RRF Hybrid Search", "Self-RAG", "CRAG", "Next.js", "LangGraph", "Supabase", "pgvector", "Claude", "Postgres", "RRF Hybrid Search", "Self-RAG", "CRAG"].map((x, i) => (
              <span key={i}>{x}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Studio tools */}
      <section className="bp-section" id="studio">
        <div className="bp-section-head reveal">
          <h2>Six ways to reshape your sources</h2>
          <p>One click turns your documents into something you can actually use — every artifact is generated from your files and downloadable.</p>
        </div>
        <div className="bp-tools reveal-group">
          {STUDIO.map((t) => (
            <div className="bp-tool" key={t.name} style={{ "--acc": t.acc }}>
              <span className="bp-tool-ic"><i className={"ti " + t.icon} /></span>
              <h3>{t.name}</h3>
              <p>{t.desc}</p>
              <span className="bp-tool-arrow"><i className="ti ti-arrow-up-right" /></span>
            </div>
          ))}
        </div>
      </section>

      {/* Retrieval capabilities */}
      <section className="bp-band" id="retrieval">
        <div className="bp-section">
          <div className="bp-section-head reveal">
            <h2>Not a toy — production RAG concepts</h2>
            <p>Built on LangGraph with the techniques used in serious retrieval systems.</p>
          </div>
          <div className="bp-caps reveal-group">
            {CONCEPTS.map((c) => (
              <div className="bp-cap" key={c.t}>
                <span className="bp-cap-ic"><i className={"ti " + c.icon} /></span>
                <div>
                  <h3>{c.t}</h3>
                  <p>{c.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bp-section" id="how">
        <div className="bp-section-head reveal">
          <h2>Watch the agent think</h2>
          <p>Every question runs a full reasoning cycle: route, rewrite, retrieve, grade, compress, generate and reflect.</p>
        </div>
        <div className="reveal-scale"><AgentFlow /></div>
      </section>

      {/* Pricing */}
      <section className="bp-section" id="pricing">
        <div className="bp-section-head reveal">
          <h2>Simple, honest pricing</h2>
          <p>Start free with your own API key. Upgrade when you need more room and your team joins in.</p>
        </div>
        <div className="bp-plans reveal-group">
          {PLANS.map((p) => (
            <div className={"bp-plan" + (p.highlight ? " featured" : "")} key={p.name}>
              {p.highlight && <span className="bp-plan-badge">Most popular</span>}
              <div className="bp-plan-name">{p.name}</div>
              <div className="bp-plan-price"><b>{p.price}</b> <span>{p.per}</span></div>
              <p className="bp-plan-tag">{p.tagline}</p>
              <Link href={p.href} className={"bp-plan-cta" + (p.highlight ? " primary" : "")}>{p.cta}</Link>
              <ul className="bp-plan-feats">
                {p.features.map((f) => <li key={f}><i className="ti ti-check" /> {f}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <p className="bp-plans-note">Free tier uses your own LLM key — so your cost stays near zero. Prices shown are illustrative for this showcase.</p>
      </section>

      {/* Formats + CTA */}
      <section className="bp-final reveal-scale">
        <div className="bp-formats">
          <span className="bp-formats-label">Works with</span>
          {FORMATS.map((f) => (<span className="bp-fmt" key={f}>{f}</span>))}
        </div>
        <h2>Ready to interrogate your documents?</h2>
        <p>Create a notebook, drop in your files, and start asking.</p>
        <Link href="/home" className="bp-btn-primary bp-btn-lg">Get Started</Link>
      </section>

      <footer className="bp-footer">
        <div className="bp-footer-main">
          <div className="bp-footer-brand">
            <a href="#" className="bp-brand bp-footer-wordmark">
              <img src="/brand/wordmark.png" alt="Insightra" />
            </a>
            <p>Insightra — chat with your documents and get grounded, cited answers.</p>
          </div>
          <div className="bp-footer-cols">
            <div className="bp-footer-col">
              <h4>Product</h4>
              <a href="#studio">Studio</a>
              <a href="#pricing">Pricing</a>
              <Link href="/docs">Docs</Link>
            </div>
            <div className="bp-footer-col">
              <h4>Get started</h4>
              <Link href="/home">Dashboard</Link>
              <Link href="/login">Sign in</Link>
              <Link href="/register">Create account</Link>
            </div>
            <div className="bp-footer-col">
              <h4>Legal</h4>
              <Link href="/terms">Terms &amp; Conditions</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/refund">Refund Policy</Link>
              <a href="mailto:support@insightra.app">Contact</a>
            </div>
          </div>
        </div>
        <div className="bp-footer-bar">
          <span>© 2026 Insightra — a showcase by LedgerLabs</span>
          <span>Grounded, cited answers.</span>
        </div>
      </footer>

      <ScrollReveal />
    </div>
  );
}
