import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { encryptSecret, decryptSecret } from "@/lib/crypto";

export const dynamic = "force-dynamic";

const mask = (stored) => { const k = decryptSecret(stored); return !k ? "" : k.length > 12 ? `${k.slice(0, 7)}…${k.slice(-4)}` : "••••••"; };
const isSet = (stored) => !!decryptSecret(stored);

const FIELDS = {
  reasoningModel: "reasoning_model",
  utilityModel: "utility_model",
  temperature: "temperature",
  maxTokens: "max_tokens",
  topK: "top_k",
  hybridSearch: "hybrid_search",
  webFallback: "web_fallback",
  reflection: "reflection",
  maxLoops: "max_loops",
};
const KEY_FIELDS = {
  anthropicKey: "anthropic_key",
  openaiKey: "openai_key",
  tavilyKey: "tavily_key",
  groqKey: "groq_key",
  googleKey: "google_key",
};

async function ensureRow(uid) {
  await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [uid]);
}

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    await ensureRow(s.uid);
    const { rows } = await query("select * from user_settings where user_id = $1", [s.uid]);
    const r = rows[0] || {};
    return NextResponse.json({
      reasoningModel: r.reasoning_model,
      utilityModel: r.utility_model,
      temperature: r.temperature,
      maxTokens: r.max_tokens,
      topK: r.top_k,
      hybridSearch: r.hybrid_search,
      webFallback: r.web_fallback,
      reflection: r.reflection,
      maxLoops: r.max_loops,
      keys: {
        anthropic: { set: isSet(r.anthropic_key), hint: mask(r.anthropic_key) },
        openai: { set: isSet(r.openai_key), hint: mask(r.openai_key) },
        tavily: { set: isSet(r.tavily_key), hint: mask(r.tavily_key) },
        groq: { set: isSet(r.groq_key), hint: mask(r.groq_key) },
        google: { set: isSet(r.google_key), hint: mask(r.google_key) },
      },
    });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(req) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    await ensureRow(s.uid);
    const body = await req.json().catch(() => ({}));
    const sets = [];
    const vals = [];
    let i = 1;

    for (const [key, col] of Object.entries(FIELDS)) {
      if (body[key] !== undefined && body[key] !== null) { sets.push(`${col} = $${i++}`); vals.push(body[key]); }
    }
    for (const [key, col] of Object.entries(KEY_FIELDS)) {
      if (typeof body[key] === "string" && body[key].trim().length > 0) { sets.push(`${col} = $${i++}`); vals.push(encryptSecret(body[key].trim())); }
    }
    if (!sets.length) return NextResponse.json({ error: "nothing to update" }, { status: 400 });

    sets.push("updated_at = now()");
    vals.push(s.uid);
    await query(`update user_settings set ${sets.join(", ")} where user_id = $${i}`, vals);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
