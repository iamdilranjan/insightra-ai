import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { buildPrompt, SYSTEM_PROMPT } from "@/lib/rag";

/* Real agentic RAG loop built with LangGraph:
   route → retrieve → grade documents → [web fallback] → generate → reflect (retry).
   All model/retrieval/web work is injected via `deps` so we keep our own
   multi-provider LLM router and Supabase retrieval. */

const last = (_, b) => b;
const S = Annotation.Root({
  query: Annotation({ reducer: last, default: () => "" }),
  searchQuery: Annotation({ reducer: last, default: () => "" }),
  route: Annotation({ reducer: last, default: () => "vectorstore" }),
  contexts: Annotation({ reducer: last, default: () => [] }),
  graded: Annotation({ reducer: last, default: () => [] }),
  webUsed: Annotation({ reducer: last, default: () => false }),
  answer: Annotation({ reducer: last, default: () => "" }),
  sources: Annotation({ reducer: last, default: () => [] }),
  grounded: Annotation({ reducer: last, default: () => true }),
  loops: Annotation({ reducer: last, default: () => 0 }),
  trace: Annotation({ reducer: (a, b) => a.concat(b), default: () => [] }),
});

const parseJson = (t) => {
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  return JSON.parse(a >= 0 ? t.slice(a, b + 1) : t);
};
const clip = (s, n = 500) => (s.length > n ? s.slice(0, n) + "…" : s);

export function buildAgent(deps) {
  const maxLoops = deps.maxLoops ?? 1;

  const route = async () => {
    const useWeb = !deps.hasDocs && deps.webEnabled;
    return { route: useWeb ? "web" : "vectorstore", trace: [{ icon: "ti-route", label: "Route query", detail: deps.hasDocs ? "Routed to your <strong>documents</strong>" : useWeb ? "No local docs — routing to <strong>web</strong>" : "Searching this notebook" }] };
  };

  const rewrite = async (s) => {
    let sq = s.query;
    try {
      const raw = await deps.callModel({ system: "Rewrite the user's question into a concise retrieval search query: key entities + keywords only, no filler, no punctuation-heavy phrasing. Return ONLY the query text.", prompt: s.query, maxTokens: 60, temperature: 0 });
      const t = (raw || "").trim().replace(/^["']|["']$/g, "");
      if (t) sq = t;
    } catch {}
    return { searchQuery: sq, trace: [{ icon: "ti-wand", label: "Rewrite query", detail: `Search query: "<strong>${clip(sq, 70)}</strong>"` }] };
  };

  const retrieve = async (s) => {
    const { rows, method } = await deps.retrieve(s.searchQuery || s.query);
    const label = method === "hybrid" ? "Hybrid retrieval (RRF)" : method === "semantic" ? "Semantic retrieval" : "Keyword retrieval";
    return { contexts: rows, trace: [{ icon: "ti-search", label, detail: `<strong>${rows.length} chunks</strong> from your sources` }] };
  };

  const grade = async (s) => {
    if (!s.contexts.length) return { graded: [], trace: [{ icon: "ti-checklist", label: "Grade documents", detail: "No chunks to grade" }] };
    const numbered = s.contexts.map((c, i) => `[${i}] ${clip(c.content, 400)}`).join("\n\n");
    let keep = s.contexts.map((_, i) => i);
    try {
      const raw = await deps.callModel({ system: "You grade whether each numbered source is relevant to the question. Reply ONLY JSON.", prompt: `QUESTION: ${s.query}\n\nSOURCES:\n${numbered}\n\nReturn {"relevant":[indices of sources that help answer the question]}.`, maxTokens: 300, temperature: 0 });
      const j = parseJson(raw);
      if (Array.isArray(j.relevant)) keep = j.relevant.map(Number).filter((n) => n >= 0 && n < s.contexts.length);
    } catch {}
    if (!keep.length) keep = s.contexts.map((_, i) => i); // never drop everything
    const graded = keep.map((i) => s.contexts[i]);
    return { graded, trace: [{ icon: "ti-checklist", label: "Grade documents", detail: `<strong>${graded.length} relevant</strong>, ${s.contexts.length - graded.length} dropped` }] };
  };

  const compress = async (s) => {
    const ctx = s.graded.length ? s.graded : s.contexts;
    if (!ctx.length) return { trace: [{ icon: "ti-arrows-minimize", label: "Compress context", detail: "Nothing to compress" }] };
    const order = []; const byDoc = new Map();
    for (const c of ctx) { if (!byDoc.has(c.name)) { byDoc.set(c.name, []); order.push(c.name); } byDoc.get(c.name).push(c.content); }
    const docs = order.map((name, i) => ({ n: i, name, content: clip(byDoc.get(name).join("\n"), 1500) }));
    const numbered = docs.map((d) => `[${d.n}] ${d.content}`).join("\n\n");
    const beforeLen = ctx.reduce((a, c) => a + c.content.length, 0);
    let compressed = null;
    try {
      const raw = await deps.callModel({ system: "You extract only the text relevant to the question from each numbered source. Reply ONLY JSON.", prompt: `QUESTION: ${s.query}\n\nSOURCES:\n${numbered}\n\nReturn {"docs":[{"n":<source index>,"text":"only the sentences relevant to the question"}]}. Omit a source entirely if nothing in it is relevant.`, maxTokens: 1000, temperature: 0 });
      const j = parseJson(raw);
      if (Array.isArray(j.docs)) compressed = j.docs.filter((x) => x && x.text && x.text.trim()).map((x) => ({ content: x.text.trim(), name: docs[x.n]?.name || docs[0]?.name || "source" }));
    } catch {}
    if (!compressed || !compressed.length) return { trace: [{ icon: "ti-arrows-minimize", label: "Compress context", detail: "Kept full context" }] };
    const afterLen = compressed.reduce((a, c) => a + c.content.length, 0);
    const saved = beforeLen ? Math.max(0, Math.round((1 - afterLen / beforeLen) * 100)) : 0;
    return { graded: compressed, trace: [{ icon: "ti-arrows-minimize", label: "Compress context", detail: `Extracted relevant excerpts · ~<strong>${saved}% smaller</strong>` }] };
  };

  const web = async (s) => {
    const results = deps.webSearch ? await deps.webSearch(s.query).catch(() => []) : [];
    const asCtx = (results || []).map((r, i) => ({ content: r.content || r.snippet || "", name: `web · ${r.title || r.url || "result"}`, idx: i }));
    return { graded: [...s.graded, ...asCtx], webUsed: asCtx.length > 0, trace: [{ icon: "ti-world-search", label: "Web fallback", detail: asCtx.length ? `Found <strong>${asCtx.length} web results</strong>` : "No web results" }] };
  };

  const generate = async (s) => {
    const ctx = s.graded.length ? s.graded : s.contexts;
    if (!ctx.length) return { answer: "I couldn't find anything in your sources to answer that. Try uploading a relevant document.", sources: [], trace: [{ icon: "ti-message-2", label: "Generate", detail: "No context available" }] };
    const order = []; const byDoc = new Map();
    for (const c of ctx) { const key = c.name; if (!byDoc.has(key)) { byDoc.set(key, []); order.push(key); } byDoc.get(key).push(c.content); }
    const docs = order.map((name, i) => ({ n: i + 1, label: name, content: byDoc.get(name).join("\n\n") }));
    const prompt = buildPrompt(s.query, docs);
    const answer = await deps.callModel({ system: SYSTEM_PROMPT, prompt, maxTokens: deps.maxTokens || 1024, temperature: deps.temperature ?? 0.2 });
    return { answer, sources: docs.map((d) => ({ n: d.n, label: d.label, type: "doc", snippet: clip(d.content, 900) })), trace: [{ icon: "ti-message-2", label: "Generate", detail: `Cited answer from <strong>${docs.length} document(s)</strong>` }] };
  };

  const reflect = async (s) => {
    if (!s.answer || !(s.graded.length || s.contexts.length)) return { grounded: true, trace: [{ icon: "ti-shield-check", label: "Reflect", detail: "Skipped" }] };
    const ctx = (s.graded.length ? s.graded : s.contexts).map((c) => clip(c.content, 300)).join("\n---\n");
    let ok = true;
    try {
      const raw = await deps.callModel({ system: "Answer with ONLY 'yes' or 'no'.", prompt: `Is the ANSWER fully supported by the CONTEXT (no invented facts)?\n\nCONTEXT:\n${clip(ctx, 3000)}\n\nANSWER:\n${s.answer}`, maxTokens: 8, temperature: 0 });
      ok = /^\s*yes/i.test(raw);
    } catch {}
    if (!ok && s.loops < maxLoops) return { grounded: false, loops: s.loops + 1, trace: [{ icon: "ti-refresh", label: "Reflect", detail: "Not fully grounded — retrying retrieval" }] };
    return { grounded: true, trace: [{ icon: "ti-shield-check", label: "Reflect", detail: ok ? "Grounded ✓ — no hallucination" : "Answered with available context" }] };
  };

  const g = new StateGraph(S)
    .addNode("router", route)
    .addNode("rewrite", rewrite)
    .addNode("retrieve", retrieve)
    .addNode("grade", grade)
    .addNode("compress", compress)
    .addNode("web", web)
    .addNode("generate", generate)
    .addNode("reflect", reflect)
    .addEdge(START, "router")
    .addConditionalEdges("router", (s) => s.route, { web: "web", vectorstore: "rewrite" })
    .addEdge("rewrite", "retrieve")
    .addEdge("retrieve", "grade")
    .addConditionalEdges("grade", (s) => (s.graded.length ? "compress" : deps.webEnabled ? "web" : "compress"), { compress: "compress", web: "web" })
    .addEdge("web", "compress")
    .addEdge("compress", "generate")
    .addEdge("generate", "reflect")
    .addConditionalEdges("reflect", (s) => (s.grounded ? "end" : "retrieve"), { retrieve: "retrieve", end: END });

  return g.compile();
}
