import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { callLLM, providerFor, PROVIDER_LABEL, resolveKey } from "@/lib/llm";
import { rateLimit, sweep } from "@/lib/rateLimit";
import { toolAllowed } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60; // Vercel: LLM + embedding calls can outlast the 10s default

const TONES = ["info", "success", "secondary", "purple", "teal"];
const MM_TONES = ["info", "success", "danger", "secondary", "purple"];
const LIST_ICONS = ["ti-bulb", "ti-trending-up", "ti-alert-triangle", "ti-target", "ti-coin", "ti-building-factory"];
const INFO_ICONS = ["ti-coin", "ti-percentage", "ti-cash", "ti-chart-line", "ti-building-bank", "ti-cloud"];

// each spec: instr (JSON shape asked of the LLM) + build (LLM json → artifact the UI renders)
const SPECS = {
  insights: {
    instr:
      'Return JSON {"items":[{"title":"short punchy insight (3-6 words)","detail":"1-2 sentence explanation","impact":"high|medium|low"}]} — 5-6 key insights from the document. Each has a bold title, a supporting detail, and an impact level.',
    build: (j) => ({
      kind: "insights",
      items: (j.items || []).map((it, i) => ({ title: it.title || it.text || "", detail: it.detail || "", impact: (it.impact || "").toLowerCase(), icon: LIST_ICONS[i % LIST_ICONS.length], tone: TONES[i % TONES.length] })),
    }),
  },
  report: {
    maxTokens: 3200,
    instr:
      'Return JSON {"title":"report title","subtitle":"one-line scope","summary":"2-3 sentence executive summary","highlights":[{"label":"metric name","value":"short value"}],"sections":[{"heading":"section title","body":"2-4 sentence analysis; use **bold** for key figures"}]}. ' +
      "Write a professional analyst brief: a crisp executive summary, 0-4 highlight figures ONLY if real numbers exist in the document, and 4-6 well-structured sections. Ground everything in the document.",
    build: (j) => ({
      kind: "report",
      title: j.title || "Report",
      subtitle: j.subtitle || "Generated from your sources",
      summary: j.summary || "",
      highlights: Array.isArray(j.highlights) ? j.highlights.slice(0, 4) : [],
      sections: Array.isArray(j.sections) ? j.sections : [],
    }),
  },
  infographic: {
    maxTokens: 3500,
    instr:
      "Return a rich, POSTER-STYLE infographic that teaches the document as JSON:\n" +
      '{"title":"BIG TITLE","subtitle":"one-line tagline","intro":"1-2 sentence overview","sections":[ ... ]}\n' +
      "Each section is ONE of these types (choose the ones that best fit THIS document — mix several):\n" +
      '• {"type":"steps","heading":"How it works","items":[{"title":"short","text":"detail"}]}  — a numbered process/flow\n' +
      '• {"type":"cards","heading":"Benefits","items":[{"icon":"keyword","title":"short","text":"detail"}]}  — icon feature grid\n' +
      '• {"type":"compare","heading":"A vs B","left":{"title":"...","points":["...","..."]},"right":{"title":"...","points":["...","..."]}}\n' +
      '• {"type":"list","heading":"Key terms","items":[{"icon":"keyword","title":"term","text":"definition"}]}\n' +
      '• {"type":"checklist","heading":"Key takeaways","items":["point","point"]}\n' +
      '• {"type":"qa","heading":"FAQ","items":[{"q":"...","a":"..."}]}\n' +
      'Produce 5-8 sections. "icon" is a one-word hint like: speed, security, server, database, cloud, users, cost, chart, scalability, reliability, settings, api, network, clock. Keep titles/labels short (2-5 words). Ground everything in the document.',
    build: (j) => ({ kind: "infographic", title: j.title || "Overview", subtitle: j.subtitle || "", intro: j.intro || "", sections: Array.isArray(j.sections) ? j.sections : [] }),
  },
  flashcards: {
    instr: 'Return JSON {"cards":[{"front":"question/term","back":"answer/definition"}]} — 5-8 study flashcards from the document.',
    build: (j) => ({ kind: "flashcards", cards: j.cards || [] }),
  },
  quiz: {
    maxTokens: 3500,
    instr:
      'Return JSON {"items":[{"q":"question","options":["a","b","c","d"],"answer":0}]}. ' +
      "Write AT LEAST 10 multiple-choice questions grounded in the document (12 if the content supports it). Each question has exactly 4 options and \"answer\" = the 0-based index of the correct option. Make the distractors plausible; vary the correct-answer position.",
    build: (j) => ({ kind: "quiz", items: (j.items || []).map((it) => ({ q: it.q, options: (it.options || []).slice(0, 4), answer: Math.min(3, Math.max(0, Number(it.answer) || 0)) })).filter((it) => it.q && it.options.length === 4) }),
  },
  compare: {
    maxTokens: 3000,
    instr:
      'Return JSON {"title":"short comparison title","a_label":"short name for Document A","b_label":"short name for Document B","rows":[{"aspect":"what is compared (2-4 words)","a":"A\'s position (concise)","b":"B\'s position (concise)"}],"shared":["a point both share"],"only_a":["a point unique to A"],"only_b":["a point unique to B"]}. ' +
      "Compare DOCUMENT A vs DOCUMENT B: 4-7 rows on the most important aspects, plus 2-4 shared points and 2-4 points unique to each. Keep every cell short. Ground strictly in the two documents — no invented facts.",
    build: (j) => ({
      kind: "compare",
      title: j.title || "Comparison",
      a_label: j.a_label || "Document A",
      b_label: j.b_label || "Document B",
      rows: (Array.isArray(j.rows) ? j.rows : []).filter((r) => r && r.aspect),
      shared: Array.isArray(j.shared) ? j.shared : [],
      only_a: Array.isArray(j.only_a) ? j.only_a : [],
      only_b: Array.isArray(j.only_b) ? j.only_b : [],
    }),
  },
  audio: {
    maxTokens: 3000,
    instr:
      'Return JSON {"title":"short episode title","segments":[{"speaker":"A","text":"..."},{"speaker":"B","text":"..."}]}. ' +
      "Write a natural, engaging PODCAST dialogue between two hosts: speaker \"A\" is MAYA — a warm, curious host who asks sharp questions and reacts naturally; speaker \"B\" is ETHAN — a knowledgeable analyst who explains clearly with the odd bit of dry wit. " +
      "They walk a listener through the key ideas of the document. 12-18 short alternating turns, genuinely conversational (interjections, follow-ups, 'right', 'exactly', 'so here's the thing') — open with a hook, close with a clear takeaway. Keep each turn 1-3 sentences. Use their names occasionally. Ground everything strictly in the document — no invented facts.",
    build: (j) => {
      let segs = (j.segments || [])
        .filter((x) => x && x.text)
        .map((x) => {
          const sp = String(x.speaker || "").trim().toLowerCase();
          const isB = sp === "b" || sp.startsWith("ethan") || sp === "2" || /expert|analyst|guest|host b/.test(sp);
          return { speaker: isB ? "B" : "A", text: String(x.text).trim() };
        });
      // safety: if the model didn't actually alternate, alternate by turn
      if (segs.length > 1 && new Set(segs.map((s) => s.speaker)).size < 2) {
        segs = segs.map((s, i) => ({ ...s, speaker: i % 2 === 0 ? "A" : "B" }));
      }
      return { kind: "audio", title: j.title || "Audio Overview", segments: segs };
    },
  },
  mindmap: {
    maxTokens: 3500,
    instr:
      "Return a DEEP, MULTI-LEVEL mind map of the document as JSON. EXACT shape (note the nesting — this example is 3 levels below the root):\n" +
      '{"root":"Central topic","branches":[{"label":"Main theme","children":[{"label":"Sub-theme","children":[{"label":"Specific detail"},{"label":"Another detail"}]}]}]}\n\n' +
      "HARD RULES:\n" +
      "- Every node MUST be an object with a \"label\" and a \"children\" array (leaf nodes use \"children\": []). Do NOT use plain strings.\n" +
      "- Go at least 3 levels deep below the root wherever the content allows (root → main theme → sub-theme → detail).\n" +
      "- 3-5 top branches; each branch 2-4 sub-themes; each sub-theme 2-4 details.\n" +
      "- Ground every node in the document; keep labels short (2-6 words).",
    build: (j) => ({ kind: "mindmap", root: j.root || "Overview", branches: Array.isArray(j.branches) ? j.branches : [] }),
  },
  contradiction: {
    maxTokens: 3200,
    instr:
      'Return JSON {"title":"short title","items":[{"topic":"what they disagree on (3-6 words)","source_a":"exact name of the first source","claim_a":"what source A states (concise)","source_b":"exact name of the second source","claim_b":"what source B states (concise)","severity":"high|medium|low","note":"1 sentence on why this tension matters or how to reconcile"}],"agreements":["a key point ALL sources agree on"]}. ' +
      "Find genuine CONTRADICTIONS or tensions BETWEEN the sources — conflicting facts, figures, conclusions or recommendations. 2-6 items if they truly exist; attribute each claim to its ACTUAL source name. If the sources broadly agree, return few or zero items and instead list the agreements. Never invent a conflict — ground strictly in the sources.",
    build: (j) => ({
      kind: "contradiction",
      title: j.title || "Contradictions",
      items: (Array.isArray(j.items) ? j.items : []).filter((x) => x && x.topic && (x.claim_a || x.claim_b)).map((x) => ({ ...x, severity: (x.severity || "medium").toLowerCase() })),
      agreements: Array.isArray(j.agreements) ? j.agreements : [],
    }),
  },
  debate: {
    maxTokens: 3600,
    instr:
      'Return JSON {"question":"the debate question grounded in the sources","pro":{"name":"Advocate","turns":["argument 1","argument 2","argument 3"]},"con":{"name":"Skeptic","turns":["counter 1","counter 2","counter 3"]},"verdict":"a balanced 2-3 sentence conclusion weighing both sides"}. ' +
      "Stage a structured DEBATE using ONLY facts from the sources on the single most debatable question the documents raise. PRO argues in favour, CON argues against. 3-4 turns each; each turn 1-2 sentences citing concrete evidence from the sources. End with a fair, evidence-weighted verdict. Ground strictly in the sources — no invented facts.",
    build: (j) => ({
      kind: "debate",
      question: j.question || "Debate",
      pro: { name: (j.pro && j.pro.name) || "Advocate", turns: (j.pro && Array.isArray(j.pro.turns) ? j.pro.turns : []).filter(Boolean) },
      con: { name: (j.con && j.con.name) || "Skeptic", turns: (j.con && Array.isArray(j.con.turns) ? j.con.turns : []).filter(Boolean) },
      verdict: j.verdict || "",
    }),
  },
  knowledgegraph: {
    maxTokens: 3000,
    instr:
      'Return JSON {"nodes":[{"id":"e1","label":"Entity name","type":"person|org|concept|place|product|metric|other"}],"edges":[{"from":"e1","to":"e2","label":"relationship (1-3 words)"}]}. ' +
      "Extract the KEY entities from the sources (8-16 nodes) and the meaningful relationships between them (edges). Use short ids like e1, e2, e3. Every edge MUST reference existing node ids. Prefer a connected graph (few orphan nodes). Ground strictly in the sources.",
    build: (j) => {
      const nodes = (Array.isArray(j.nodes) ? j.nodes : []).filter((n) => n && n.id && n.label).slice(0, 18).map((n) => ({ id: String(n.id), label: n.label, type: (n.type || "other").toLowerCase() }));
      const ids = new Set(nodes.map((n) => n.id));
      const edges = (Array.isArray(j.edges) ? j.edges : []).filter((e) => e && ids.has(String(e.from)) && ids.has(String(e.to)) && String(e.from) !== String(e.to)).slice(0, 30).map((e) => ({ from: String(e.from), to: String(e.to), label: e.label || "" }));
      return { kind: "knowledgegraph", nodes, edges };
    },
  },
  interview: {
    maxTokens: 3400,
    instr:
      'Return JSON {"persona":{"name":"fitting name or the subject/author identity from the sources","role":"who they are, from the sources","avatar_initial":"ONE letter"},"intro":"1-2 sentence first-person intro","qa":[{"q":"a question a curious reader would ask","a":"the persona\'s FIRST-PERSON answer, grounded in the sources"}]}. ' +
      "Build a PERSONA that embodies the source (its author, subject, or the document itself) and answer 4-6 likely questions in FIRST PERSON (\"I…\"), strictly grounded in the sources. Answers 1-3 sentences, natural and characterful — never invent facts beyond the sources.",
    build: (j) => ({
      kind: "interview",
      persona: { name: (j.persona && j.persona.name) || "The Document", role: (j.persona && j.persona.role) || "", initial: String((j.persona && (j.persona.avatar_initial || j.persona.name)) || "D").trim().charAt(0).toUpperCase() || "D" },
      intro: j.intro || "",
      qa: (Array.isArray(j.qa) ? j.qa : []).filter((x) => x && x.q && x.a),
    }),
  },
  comic: {
    maxTokens: 3200,
    instr:
      'Return JSON {"title":"short title","panels":[{"scene":"vivid one-line description of what we SEE in the panel","caption":"1 short narration line","dialogue":"optional short speech bubble, or empty string"}]}. ' +
      "Turn the key story or argument of the document into a 4-6 panel COMIC storyboard. Each panel needs a vivid visual scene, a short caption, and optional dialogue. Make it flow like a story. Ground it in the document.",
    build: (j) => ({ kind: "comic", title: j.title || "Storyboard", panels: (Array.isArray(j.panels) ? j.panels : []).filter((p) => p && (p.scene || p.caption)).slice(0, 6) }),
  },
  briefing: {
    maxTokens: 1400,
    instr:
      'Return JSON {"headline":"one crisp line on what these sources are about","points":["key point","key point","key point"],"questions":["a sharp question worth asking","another","another"]}. ' +
      "Give a quick BRIEFING of the sources: a one-line headline, 3-4 key points a reader should know, and 3 genuinely useful questions to ask next. Keep each item short. Ground strictly in the sources.",
    build: (j) => ({
      kind: "briefing",
      headline: j.headline || "",
      points: Array.isArray(j.points) ? j.points.slice(0, 4) : [],
      questions: Array.isArray(j.questions) ? j.questions.slice(0, 3) : [],
    }),
  },
};

// artifacts that read every source separately, with source names labelled
const MULTIDOC = new Set(["contradiction", "debate", "knowledgegraph"]);

function parseJson(text) {
  let t = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const a = t.indexOf("{"); const b = t.lastIndexOf("}");
  if (a >= 0 && b > a) t = t.slice(a, b + 1);
  return JSON.parse(t);
}

export async function POST(req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  sweep();
  const rl = rateLimit(`studio:${s.uid}`, { limit: 15, windowMs: 60000 });
  if (!rl.ok) return NextResponse.json({ error: "rate_limited", message: `Too many generations — wait ${rl.retryAfter}s and try again.` }, { status: 429, headers: { "retry-after": String(rl.retryAfter) } });

  try {
    const { rows: nb } = await query("select id, reasoning_model from notebooks where id = $1 and user_id = $2", [params.id, s.uid]);
    if (!nb.length) return NextResponse.json({ error: "not found" }, { status: 404 });

    const body = await req.json().catch(() => ({}));
    const type = body.type;
    const spec = SPECS[type];
    if (!spec) return NextResponse.json({ error: "unknown artifact" }, { status: 400 });

    await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [s.uid]);
    const { rows: setRows } = await query("select * from user_settings where user_id = $1", [s.uid]);
    const cfg = setRows[0];

    // plan gating — premium Studio tools require Pro
    if (!toolAllowed(cfg.plan, type) && type !== "briefing") {
      return NextResponse.json({ error: "upgrade_required", message: "This tool is part of Pro. Upgrade to unlock it." }, { status: 403 });
    }

    const model = nb[0].reasoning_model || cfg.reasoning_model;
    const provider = providerFor(model);
    const apiKey = resolveKey(cfg, provider);
    if (!apiKey) return NextResponse.json({ error: "no_key", message: `Add your ${PROVIDER_LABEL[provider]} API key in Settings.` }, { status: 400 });

    // gather document text (optionally filtered to selected sources), capped
    const sel = Array.isArray(body.source_ids) ? body.source_ids : null;
    if (sel && sel.length === 0) return NextResponse.json({ error: "no_docs", message: "No sources selected — tick at least one document." }, { status: 400 });
    const args = [params.id];
    let where = "c.notebook_id = $1";
    if (sel) { where += " and c.document_id = any($2::uuid[])"; args.push(sel); }
    // fair share per document — a large doc must not starve the other selected sources
    const { rows: chunks } = await query(
      `select content, document_id, name from (
         select c.content, c.document_id, d.name, row_number() over (partition by c.document_id order by c.idx) rn
         from chunks c join documents d on d.id = c.document_id where ${where}
       ) t where rn <= 30 order by document_id, rn`,
      args
    );
    if (!chunks.length) return NextResponse.json({ error: "no_docs", message: "Upload a source first." }, { status: 400 });

    // group chunks by document (so tools like Compare can see them separately)
    const byDoc = new Map();
    for (const c of chunks) { if (!byDoc.has(c.document_id)) byDoc.set(c.document_id, { name: c.name, parts: [] }); byDoc.get(c.document_id).parts.push(c.content); }
    const docs = [...byDoc.values()].map((d) => ({ name: d.name, content: d.parts.join("\n\n") }));

    let context;
    if (type === "compare") {
      if (docs.length < 2) return NextResponse.json({ error: "no_docs", message: "Select at least two documents to compare." }, { status: 400 });
      const clip = (t) => (t.length > 5500 ? t.slice(0, 5500) : t);
      context = `DOCUMENT A — "${docs[0].name}":\n${clip(docs[0].content)}\n\n----\n\nDOCUMENT B — "${docs[1].name}":\n${clip(docs[1].content)}`;
    } else if (MULTIDOC.has(type)) {
      if ((type === "contradiction" || type === "debate") && docs.length < 2) {
        return NextResponse.json({ error: "no_docs", message: "Select at least two sources — this tool compares across them." }, { status: 400 });
      }
      const clip = (t) => (t.length > 4500 ? t.slice(0, 4500) : t);
      context = docs.map((d, i) => `SOURCE ${i + 1} — "${d.name}":\n${clip(d.content)}`).join("\n\n----\n\n");
      if (context.length > 14000) context = context.slice(0, 14000);
    } else {
      // clip EACH selected doc so all of them fit (a big doc must not crowd out the rest)
      const per = Math.max(2500, Math.floor(12000 / docs.length));
      context = docs.map((d) => (d.content.length > per ? d.content.slice(0, per) : d.content)).join("\n\n----\n\n");
      if (context.length > 14000) context = context.slice(0, 14000);
    }

    const system = "You generate structured study artifacts strictly from the provided document text. Ground everything in the document. Output ONLY valid minified JSON matching the requested shape — no markdown fences, no commentary.";
    const labelled = type === "compare" || MULTIDOC.has(type);
    const prompt = `${spec.instr}\n\n${labelled ? context : "DOCUMENT:\n" + context}`;

    const raw = await callLLM({ model, apiKey, system, prompt, maxTokens: Math.max(cfg.max_tokens || 1024, spec.maxTokens || 2048), temperature: 0.2 });

    let json;
    try { json = parseJson(raw); } catch { return NextResponse.json({ error: "parse", message: "The model returned invalid data. Try again." }, { status: 502 }); }

    return NextResponse.json(spec.build(json));
  } catch (e) {
    return NextResponse.json({ error: e.message || "generation failed" }, { status: 500 });
  }
}
