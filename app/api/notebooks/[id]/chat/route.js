import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { callLLM, providerFor, PROVIDER_LABEL, resolveKey } from "@/lib/llm";
import { embedTexts, toVectorLiteral } from "@/lib/embed";
import { buildAgent } from "@/lib/agentGraph";
import { rateLimit, sweep } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60; // Vercel: LLM + embedding calls can outlast the 10s default

export async function POST(req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  sweep();
  const rl = rateLimit(`chat:${s.uid}`, { limit: 20, windowMs: 60000 });
  if (!rl.ok) return NextResponse.json({ error: "rate_limited", message: `Too many requests — wait ${rl.retryAfter}s and try again.` }, { status: 429, headers: { "retry-after": String(rl.retryAfter) } });

  try {
    const { rows: nb } = await query("select id, reasoning_model from notebooks where id = $1 and user_id = $2", [params.id, s.uid]);
    if (!nb.length) return NextResponse.json({ error: "not found" }, { status: 404 });

    const body = await req.json().catch(() => ({}));
    const q = (body.query || "").trim();
    const sourceIds = Array.isArray(body.source_ids) ? body.source_ids.slice(0, 200) : null;
    if (!q) return NextResponse.json({ error: "empty query" }, { status: 400 });
    if (q.length > 4000) return NextResponse.json({ error: "too_long", message: "Question is too long (max 4000 characters)." }, { status: 400 });

    // strict source filter: only CHECKED documents are searched. If the user
    // unchecked everything (empty selection) but docs exist, ask them to pick one.
    if (sourceIds && sourceIds.length === 0) {
      const { rows: tot } = await query("select count(*)::int n from chunks where notebook_id = $1", [params.id]);
      if (tot[0].n > 0) {
        return NextResponse.json({
          answer: "No sources are selected. Tick at least one document in the Sources panel to search it.",
          sources: [],
          trace: [{ icon: "ti-alert-circle", label: "No sources selected", detail: "Select a document on the left to include it" }],
          meta: {},
        });
      }
    }

    await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [s.uid]);
    const { rows: setRows } = await query("select * from user_settings where user_id = $1", [s.uid]);
    const cfg = setRows[0];
    const model = nb[0].reasoning_model || cfg.reasoning_model; // per-notebook override
    const provider = providerFor(model);
    const apiKey = resolveKey(cfg, provider);
    if (!apiKey) {
      return NextResponse.json({ error: "no_key", message: `Add your ${PROVIDER_LABEL[provider]} API key in Settings to use ${model}.` }, { status: 400 });
    }
    const embedCfg = { google_key: resolveKey(cfg, "google"), openai_key: resolveKey(cfg, "openai") };
    const tavilyKey = resolveKey(cfg, "tavily");
    const topK = cfg.top_k || 8;

    const filterArgs = [params.id];
    let filterSql = "c.notebook_id = $1";
    if (sourceIds) { filterSql += " and c.document_id = any($2::uuid[])"; filterArgs.push(sourceIds); }

    const { rows: cnt } = await query(`select count(*)::int n from chunks c where ${filterSql}`, filterArgs);
    const hasDocs = cnt[0].n > 0;

    // ---- hybrid retrieval with Reciprocal Rank Fusion (semantic + keyword) ----
    const RRF_K = 60;
    const pool = topK * 3;
    const retrieve = async (queryText) => {
      // semantic ranking
      let sem = [];
      const qvec = await embedTexts([queryText], embedCfg);
      if (qvec && qvec[0]) {
        const p = filterArgs.length + 1;
        sem = (await query(
          `select c.id, c.content, c.idx, d.name, d.type from chunks c join documents d on d.id = c.document_id
            where ${filterSql} and c.embedding is not null order by c.embedding <=> $${p}::vector limit ${pool}`,
          [...filterArgs, toVectorLiteral(qvec[0])]
        )).rows;
      }
      // keyword ranking
      let kw = [];
      const terms = [...new Set((queryText.toLowerCase().match(/[a-z0-9]{2,}/g) || []))];
      if (terms.length) {
        const p = filterArgs.length + 1;
        kw = (await query(
          `select c.id, c.content, c.idx, d.name, d.type from chunks c join documents d on d.id = c.document_id
            where ${filterSql} and c.tsv @@ to_tsquery('english', $${p}) order by ts_rank(c.tsv, to_tsquery('english', $${p})) desc limit ${pool}`,
          [...filterArgs, terms.join(" | ")]
        )).rows;
      }
      // fuse: score = Σ 1/(RRF_K + rank) across both lists
      const fused = new Map();
      const add = (list) => list.forEach((r, rank) => {
        const e = fused.get(r.id) || { row: r, score: 0 };
        e.score += 1 / (RRF_K + rank);
        fused.set(r.id, e);
      });
      add(sem); add(kw);
      const ranked = [...fused.values()].sort((a, b) => b.score - a.score);
      // coverage: seed with the single best chunk from EACH document that surfaced,
      // so multi-source answers actually draw on every selected source, then fill
      // the remaining slots by global fused score.
      const bestPerDoc = new Map();
      for (const e of ranked) { const k = e.row.name; if (!bestPerDoc.has(k)) bestPerDoc.set(k, e); }
      const seed = [...bestPerDoc.values()];
      const seedIds = new Set(seed.map((e) => e.row.id));
      const rest = ranked.filter((e) => !seedIds.has(e.row.id));
      let rows = [...seed, ...rest].slice(0, Math.max(topK, seed.length)).map((e) => e.row);
      const method = sem.length && kw.length ? "hybrid" : sem.length ? "semantic" : "keyword";
      // last resort: first chunks
      if (!rows.length) {
        rows = (await query(`select c.id, c.content, c.idx, d.name, d.type from chunks c join documents d on d.id = c.document_id where ${filterSql} order by c.idx limit ${topK}`, filterArgs)).rows;
      }
      return { rows, method };
    };

    const webSearch = tavilyKey
      ? async (queryText) => {
          const res = await fetch("https://api.tavily.com/search", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ api_key: tavilyKey, query: queryText, max_results: 3, search_depth: "basic" }),
          });
          const d = await res.json();
          return (d.results || []).map((r) => ({ title: r.title, url: r.url, content: r.content }));
        }
      : null;

    const agent = buildAgent({
      hasDocs,
      webEnabled: !!tavilyKey,
      maxLoops: Math.min(cfg.max_loops ?? 1, 2),
      maxTokens: cfg.max_tokens || 1024,
      temperature: cfg.temperature ?? 0.2,
      retrieve,
      webSearch,
      callModel: ({ system, prompt, maxTokens, temperature }) => callLLM({ model, apiKey, system, prompt, maxTokens, temperature }),
    });

    // ---- stream the run over SSE: real-time trace steps + word-streamed answer ----
    const encoder = new TextEncoder();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const stream = new ReadableStream({
      async start(controller) {
        const send = (o) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(o)}\n\n`));
        try {
          let answer = "";
          let sources = [];
          const meta = { model, provider: PROVIDER_LABEL[provider], webUsed: false, loops: 0 };
          // agent.stream (updates mode) yields each node's returned delta as it runs
          for await (const update of await agent.stream({ query: q }, { recursionLimit: 40, streamMode: "updates" })) {
            for (const node of Object.keys(update || {})) {
              const u = update[node] || {};
              if (Array.isArray(u.trace)) for (const t of u.trace) send({ type: "step", icon: t.icon, label: t.label, detail: t.detail });
              if (typeof u.answer === "string") answer = u.answer;
              if (Array.isArray(u.sources)) sources = u.sources;
              if (typeof u.webUsed === "boolean") meta.webUsed = u.webUsed;
              if (typeof u.loops === "number") meta.loops = u.loops;
            }
          }
          const words = (answer || "").split(/(\s+)/);
          for (const w of words) { send({ type: "token", t: w }); await wait(10); }
          // rough usage log (estimated tokens; the agent runs several LLM calls)
          const outTok = Math.round((answer || "").length / 4);
          query("insert into usage_events (user_id, notebook_id, kind, model, in_tokens, out_tokens) values ($1,$2,$3,$4,$5,$6)",
            [s.uid, params.id, "chat", model, Math.round(q.length / 4) + outTok * 3, outTok]).catch(() => {});
          send({ type: "done", sources, meta });
        } catch (e) {
          send({ type: "error", message: e.message || "chat failed" });
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" },
    });
  } catch (e) {
    return NextResponse.json({ error: e.message || "chat failed" }, { status: 500 });
  }
}
