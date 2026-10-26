import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { callLLM, providerFor, PROVIDER_LABEL, resolveKey } from "@/lib/llm";
import { embedTexts, toVectorLiteral } from "@/lib/embed";
import { buildPrompt, SYSTEM_PROMPT } from "@/lib/rag";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60; // Vercel: LLM + embedding calls can outlast the 10s default

// Ask across ALL of the user's notebooks — hybrid RAG over every chunk they own.
export async function POST(req) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const body = await req.json().catch(() => ({}));
    const q = (body.query || "").trim();
    if (!q) return NextResponse.json({ error: "empty query" }, { status: 400 });

    await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [s.uid]);
    const { rows: setRows } = await query("select * from user_settings where user_id = $1", [s.uid]);
    const cfg = setRows[0];
    const model = cfg.reasoning_model;
    const provider = providerFor(model);
    const apiKey = resolveKey(cfg, provider);
    if (!apiKey) return NextResponse.json({ error: "no_key", message: `Add your ${PROVIDER_LABEL[provider]} API key in Settings to search across notebooks.` }, { status: 400 });
    const embedCfg = { google_key: resolveKey(cfg, "google"), openai_key: resolveKey(cfg, "openai") };

    const topK = 8, RRF_K = 60, pool = topK * 3;
    const SELECT =
      `select c.id, c.content, d.name doc, nb.title nb, nb.id nb_id from chunks c
         join documents d on d.id = c.document_id join notebooks nb on nb.id = c.notebook_id`;

    let sem = [];
    const qvec = await embedTexts([q], embedCfg);
    if (qvec && qvec[0]) {
      sem = (await query(`${SELECT} where d.user_id = $1 and c.embedding is not null order by c.embedding <=> $2::vector limit ${pool}`, [s.uid, toVectorLiteral(qvec[0])])).rows;
    }
    let kw = [];
    const terms = [...new Set((q.toLowerCase().match(/[a-z0-9]{2,}/g) || []))];
    if (terms.length) {
      kw = (await query(`${SELECT} where d.user_id = $1 and c.tsv @@ to_tsquery('english', $2) order by ts_rank(c.tsv, to_tsquery('english', $2)) desc limit ${pool}`, [s.uid, terms.join(" | ")])).rows;
    }

    const fused = new Map();
    const add = (list) => list.forEach((r, rank) => { const e = fused.get(r.id) || { row: r, score: 0 }; e.score += 1 / (RRF_K + rank); fused.set(r.id, e); });
    add(sem); add(kw);
    const rows = [...fused.values()].sort((a, b) => b.score - a.score).slice(0, topK).map((e) => e.row);
    if (!rows.length) return NextResponse.json({ answer: "I couldn't find anything across your notebooks for that.", sources: [] });

    const order = []; const byDoc = new Map(); const nbByLabel = {};
    for (const r of rows) {
      const label = `${r.doc} · ${r.nb}`;
      if (!byDoc.has(label)) { byDoc.set(label, []); order.push(label); nbByLabel[label] = r.nb_id; }
      byDoc.get(label).push(r.content);
    }
    const docs = order.map((label, i) => ({ n: i + 1, label, content: byDoc.get(label).join("\n\n") }));
    const answer = await callLLM({ model, apiKey, system: SYSTEM_PROMPT, prompt: buildPrompt(q, docs), maxTokens: cfg.max_tokens || 1024, temperature: cfg.temperature ?? 0.2 });

    return NextResponse.json({ answer, sources: docs.map((d) => ({ n: d.n, label: d.label, nb_id: nbByLabel[d.label] })) });
  } catch (e) {
    return NextResponse.json({ error: e.message || "search failed" }, { status: 500 });
  }
}
