/* ============================================================
   AgentAPI — single place the UI talks to the "agent".
   Right now runs a realistic MOCK so the front-end is fully
   demoable with no server. Flip USE_BACKEND when the API is
   ready and implement runBackend() to consume your SSE stream.

   Callback contract (all optional):
     cb.onStep(step)            -> returns stepId
     cb.onStepDone(stepId, {detail, tags})
     cb.onAnswer(html, sources) -> replace assistant bubble
   ============================================================ */

export const USE_BACKEND = true;

import { renderMarkdown } from "@/lib/md";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

const formatAnswer = (text) => renderMarkdown((text || "").trim());

export const ICONS = {
  pdf: "ti-file-type-pdf",
  docx: "ti-file-type-docx",
  txt: "ti-file-text",
  csv: "ti-file-type-csv",
  md: "ti-markdown",
  url: "ti-world",
  video: "ti-brand-youtube",
};
export const typeClass = (ext) =>
  ["pdf", "docx", "txt", "csv", "md", "url", "video"].includes(ext) ? ext : "txt";

export async function run(query, sources, cb, notebookId) {
  if (USE_BACKEND && notebookId) return runBackend(query, sources, cb, notebookId);
  return runMock(query, sources, cb);
}

/* ---- Real agentic backend (LangGraph) over SSE: live trace + streamed answer ---- */
async function runBackend(query, sources, cb, notebookId) {
  const res = await fetch(`/api/notebooks/${notebookId}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, source_ids: sources.map((x) => x.id) }),
  });

  const ct = res.headers.get("content-type") || "";

  // JSON path — guard responses (no sources selected message, no_key error, etc.)
  if (!ct.includes("text/event-stream")) {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || data.error || "Request failed");
    for (const step of data.trace || []) {
      const id = cb.onStep({ icon: step.icon, label: step.label, detail: "…" });
      await wait(300);
      cb.onStepDone(id, { detail: step.detail });
    }
    const full = data.answer || "";
    cb.onAnswer(formatAnswer(full), data.sources || []);
    return;
  }

  // SSE path — parse events as they stream in
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let answer = "";
  let stepId = null;

  const handle = (obj) => {
    if (obj.type === "step") {
      const id = cb.onStep({ icon: obj.icon, label: obj.label, detail: "…" });
      cb.onStepDone(id, { detail: obj.detail });
      stepId = id;
    } else if (obj.type === "token") {
      answer += obj.t;
      cb.onAnswer(`<p>${esc(answer)}</p>`, null);
    } else if (obj.type === "done") {
      cb.onAnswer(formatAnswer(answer), obj.sources || []);
    } else if (obj.type === "error") {
      throw new Error(obj.message || "chat failed");
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const parts = buf.split("\n\n");
    buf = parts.pop();
    for (const part of parts) {
      const line = part.trim();
      if (!line.startsWith("data:")) continue;
      let obj;
      try { obj = JSON.parse(line.slice(5).trim()); } catch { continue; }
      handle(obj);
    }
  }
}

/* ---- MOCK: a realistic agentic run ---- */
async function runMock(query, sources, cb) {
  const hasDocs = sources.length > 0;
  const isCompare = /compare|vs|versus|year over year|yoy|difference/i.test(query);

  // 1. Route
  let id = cb.onStep({ icon: "ti-route", label: "Route query", detail: "Deciding how to answer…" });
  await wait(650);
  cb.onStepDone(id, {
    detail: hasDocs ? "Routed to <strong>vector store</strong>" : "No sources — routed to <strong>web search</strong>",
    tags: [{ text: hasDocs ? "vectorstore" : "web" }, { text: isCompare ? "multi-part" : "single" }],
  });

  // 2. Rewrite / decompose
  id = cb.onStep({ icon: "ti-wand", label: "Rewrite & decompose", detail: "Optimising the query for retrieval…" });
  await wait(700);
  cb.onStepDone(id, {
    detail: isCompare ? "Split into <strong>2 sub-queries</strong>" : "Query rewritten for retrieval",
    tags: isCompare ? [{ text: "sub-query 1" }, { text: "sub-query 2" }] : [{ text: "1 query" }],
  });

  let weak = false;
  if (hasDocs) {
    // 3. Retrieve
    id = cb.onStep({ icon: "ti-search", label: "Hybrid retrieval", detail: "Semantic + keyword search…" });
    await wait(850);
    const retrieved = 8;
    cb.onStepDone(id, {
      detail: `Retrieved <strong>${retrieved} chunks</strong> from ${sources.length} source(s)`,
      tags: [{ text: "semantic" }, { text: "bm25" }, { text: "reranked" }],
    });

    // 4. Grade
    id = cb.onStep({ icon: "ti-checklist", label: "Grade documents", detail: "Scoring each chunk for relevance…" });
    await wait(800);
    const relevant = 5;
    weak = relevant < 3;
    cb.onStepDone(id, {
      detail: `<strong>${relevant} relevant</strong>, ${retrieved - relevant} dropped`,
      tags: [
        { text: `${relevant} kept`, kind: "ok" },
        { text: `${retrieved - relevant} dropped`, kind: "drop" },
      ],
    });
  } else {
    weak = true;
  }

  // 5. Web fallback (only if weak / no docs)
  if (weak) {
    id = cb.onStep({ icon: "ti-world-search", label: "Web search fallback", detail: "Local context weak — searching the web…" });
    await wait(950);
    cb.onStepDone(id, { detail: "Found <strong>3 web results</strong>", tags: [{ text: "web", kind: "ok" }] });
  }

  // 6. Generate
  id = cb.onStep({ icon: "ti-message-2", label: "Generate answer", detail: "Composing a grounded answer…" });
  await wait(700);
  cb.onStepDone(id, { detail: "Answer drafted with citations" });

  // 7. Reflect
  id = cb.onStep({ icon: "ti-refresh", label: "Reflect", detail: "Checking the answer is grounded…" });
  await wait(650);
  cb.onStepDone(id, { detail: "Grounded ✓ — no hallucination detected", tags: [{ text: "grounded", kind: "ok" }] });

  // Compose + stream the answer
  const answer = buildMockAnswer(query, hasDocs, weak);
  await streamHtml(cb, answer.paras, answer.sources);
}

async function streamHtml(cb, paras, sources) {
  for (let i = 0; i < paras.length; i++) {
    const words = paras[i].split(" ");
    let built = "";
    for (const w of words) {
      built += (built ? " " : "") + w;
      const html = paras.slice(0, i).map((p) => `<p>${p}</p>`).join("") + `<p>${built}</p>`;
      cb.onAnswer(html, null);
      await wait(16);
    }
  }
  cb.onAnswer(paras.map((p) => `<p>${p}</p>`).join(""), sources);
}

/* ============================================================
   STUDIO ARTIFACTS  (Mind Map, Summary, FAQ, Timeline, …)
   generateArtifact(type, sources) -> resolves with the data
   the UI renders. Backend later: POST /studio { type, source_ids }.
   ============================================================ */
export async function generateArtifact(type, sources, notebookId) {
  if (USE_BACKEND && notebookId) {
    const res = await fetch(`/api/notebooks/${notebookId}/studio`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, source_ids: sources.map((x) => x.id) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || data.error || "Generation failed");
    return data;
  }
  await wait(1100 + Math.random() * 700); // mock fallback
  const gen = ARTIFACTS[type];
  return gen ? gen(sources) : { kind: "text", body: ["Nothing to generate yet."] };
}

const ARTIFACTS = {
  mindmap: () => ({
    kind: "mindmap",
    root: "Annual Report 2023",
    branches: [
      { label: "Revenue", tone: "info", children: ["$4.28B total", "+12.4% YoY", "Services +21%"] },
      { label: "Profitability", tone: "success", children: ["Op. margin 18.6%", "+130 bps", "Cost discipline"] },
      { label: "Risks", tone: "danger", children: ["FX exposure", "Supply chain", "Regulatory"] },
      { label: "Outlook", tone: "secondary", children: ["Guidance raised", "Capex plan", "New markets"] },
    ],
  }),
  summary: () => ({
    kind: "text",
    body: [
      "The company delivered <strong>total revenue of $4.28&nbsp;billion</strong>, a 12.4% increase year over year, led by a 21% expansion in the services segment.",
      "<strong>Operating margin improved 130 bps to 18.6%</strong> on the back of tighter cost control and a more favourable product mix.",
      "Management <strong>raised full-year guidance</strong> and outlined a capital-expenditure plan focused on new-market entry, while flagging FX and supply-chain risks.",
    ],
  }),
  insights: () => ({
    kind: "list",
    items: [
      { icon: "ti-trending-up", text: "Services now contribute 34% of revenue, up from 30% last year." },
      { icon: "ti-coin", text: "Free cash flow rose 18% to $1.1B, funding a higher dividend." },
      { icon: "ti-alert-triangle", text: "~40% of revenue is FX-exposed — a 5% USD move shifts EPS by ~3%." },
      { icon: "ti-building-factory", text: "Two new facilities planned to de-risk the supply chain by FY25." },
    ],
  }),
  faq: () => ({
    kind: "faq",
    items: [
      { q: "What was total revenue?", a: "$4.28 billion, up 12.4% year over year." },
      { q: "How did margins move?", a: "Operating margin improved 130 basis points to 18.6%." },
      { q: "What are the main risks?", a: "Foreign-exchange exposure, supply-chain concentration and regulatory change." },
      { q: "Did guidance change?", a: "Yes — management raised full-year guidance." },
    ],
  }),
  timeline: () => ({
    kind: "timeline",
    items: [
      { date: "Q1", title: "Services segment crosses 30% of revenue", tone: "info" },
      { date: "Q2", title: "New supply agreement signed", tone: "success" },
      { date: "Q3", title: "Guidance raised on strong demand", tone: "secondary" },
      { date: "Q4", title: "Record free cash flow of $1.1B", tone: "success" },
    ],
  }),
  financials: () => ({
    kind: "kpis",
    items: [
      { label: "Revenue", value: "$4.28B", delta: "+12.4%", tone: "success" },
      { label: "Operating margin", value: "18.6%", delta: "+130 bps", tone: "success" },
      { label: "Net income", value: "$0.79B", delta: "+9.2%", tone: "success" },
      { label: "Free cash flow", value: "$1.10B", delta: "+18%", tone: "success" },
      { label: "Total debt", value: "$2.40B", delta: "-4.1%", tone: "info" },
      { label: "EPS", value: "$3.12", delta: "+11%", tone: "success" },
    ],
  }),
  report: () => ({
    kind: "report",
    title: "Annual Report — Analyst Brief",
    subtitle: "Generated from 2 sources · 47 chunks",
    sections: [
      { heading: "Overview", body: "The company closed FY2023 with <strong>record revenue of $4.28&nbsp;billion</strong> (+12.4% YoY) and expanding profitability, driven by a fast-growing services segment and disciplined cost control." },
      { heading: "Financial Performance", body: "Operating margin rose 130&nbsp;bps to <strong>18.6%</strong>, net income reached $0.79&nbsp;billion (+9.2%), and free cash flow grew 18% to $1.10&nbsp;billion — comfortably funding a higher dividend and modest deleveraging (total debt −4.1%)." },
      { heading: "Segment Highlights", body: "Services now contributes <strong>34% of revenue</strong>, up from 30%, growing 21% year over year. Product revenue was broadly flat, reflecting a deliberate mix shift toward recurring, higher-margin lines." },
      { heading: "Risks", body: "Roughly 40% of revenue is FX-exposed (a 5% USD move shifts EPS ~3%), supply-chain concentration remains elevated, and regulatory change in two key markets could pressure timelines." },
      { heading: "Outlook", body: "Management <strong>raised full-year guidance</strong> and outlined a capital-expenditure plan focused on new-market entry and two facilities to de-risk the supply chain by FY25." },
    ],
  }),
  infographic: () => ({
    kind: "infographic",
    headline: "FY2023 at a glance",
    stats: [
      { icon: "ti-coin", label: "Total revenue", value: "$4.28B", sub: "+12.4% YoY", pct: 88, tone: "primary" },
      { icon: "ti-percentage", label: "Operating margin", value: "18.6%", sub: "+130 bps", pct: 62, tone: "success" },
      { icon: "ti-cash", label: "Free cash flow", value: "$1.10B", sub: "+18%", pct: 73, tone: "info" },
      { icon: "ti-cloud", label: "Services mix", value: "34%", sub: "of revenue", pct: 34, tone: "secondary" },
      { icon: "ti-building-bank", label: "Total debt", value: "$2.40B", sub: "-4.1%", pct: 40, tone: "purple" },
      { icon: "ti-chart-line", label: "EPS", value: "$3.12", sub: "+11%", pct: 68, tone: "teal" },
    ],
  }),
  flashcards: () => ({
    kind: "flashcards",
    cards: [
      { front: "What was total revenue in FY2023?", back: "$4.28 billion — a 12.4% increase year over year." },
      { front: "How much did operating margin improve?", back: "Up 130 basis points to 18.6%, on cost discipline and mix." },
      { front: "What share of revenue is services now?", back: "34%, up from 30%, growing 21% YoY." },
      { front: "What is the company's biggest financial risk?", back: "FX exposure — ~40% of revenue; a 5% USD move shifts EPS ~3%." },
      { front: "What did management do with guidance?", back: "Raised full-year guidance on strong demand." },
      { front: "How much free cash flow was generated?", back: "$1.10 billion, up 18%, funding a higher dividend." },
    ],
  }),
  quiz: () => ({
    kind: "quiz",
    items: [
      { q: "What was FY2023 total revenue?", options: ["$3.81B", "$4.28B", "$4.90B", "$2.40B"], answer: 1 },
      { q: "Operating margin improved by how much?", options: ["+50 bps", "+90 bps", "+130 bps", "+210 bps"], answer: 2 },
      { q: "Services now make up what share of revenue?", options: ["24%", "30%", "34%", "41%"], answer: 2 },
      { q: "Which is the primary risk cited?", options: ["Interest rates", "FX exposure", "Talent", "Litigation"], answer: 1 },
      { q: "Free cash flow grew by:", options: ["+9%", "+12%", "+18%", "+25%"], answer: 2 },
    ],
  }),
};

function buildMockAnswer(query, hasDocs, usedWeb) {
  if (!hasDocs && usedWeb) {
    return {
      paras: [
        `You haven't added any sources yet, so I answered using a <strong>web search</strong> fallback. <a class="nb-cite" href="#">1</a>`,
        `Upload your documents in the <strong>Sources</strong> panel to get answers grounded in your own data with page-level citations.`,
      ],
      sources: [{ n: 1, label: "web · example.com", type: "txt" }],
    };
  }
  return {
    paras: [
      `Based on the selected sources, total revenue was <strong>$4.28&nbsp;billion</strong>, up <strong>12.4%</strong> year over year from $3.81&nbsp;billion. <a class="nb-cite" href="#">1</a><a class="nb-cite" href="#">2</a>`,
      `Growth was driven primarily by the services segment, which grew 21% and now accounts for 34% of total revenue. <a class="nb-cite" href="#">2</a>`,
      `Operating margin improved by 130 basis points to 18.6%, reflecting better cost discipline. <a class="nb-cite" href="#">3</a>`,
    ],
    sources: [
      { n: 1, label: "AnnualReport.pdf · p.12", type: "pdf" },
      { n: 2, label: "AnnualReport.pdf · p.14", type: "pdf" },
      { n: 3, label: "AnnualReport.pdf · p.27", type: "pdf" },
    ],
  };
}
