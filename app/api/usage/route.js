import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// rough blended $/1k tokens for a cost estimate
const RATE = { "claude-opus-4-8": 0.012, "claude-sonnet-5": 0.004, "claude-haiku-4-5-20251001": 0.001 };
const rate = (m) => RATE[m] ?? 0;

export async function GET(req) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const nb = new URL(req.url).searchParams.get("nb");
  const scope = nb ? " and notebook_id = $2" : "";
  const args = nb ? [s.uid, nb] : [s.uid];
  try {
    const { rows: tot } = await query(
      "select count(*)::int queries, coalesce(sum(in_tokens),0)::int intok, coalesce(sum(out_tokens),0)::int outtok from usage_events where user_id = $1" + scope,
      args
    );
    const { rows: byModel } = await query(
      "select coalesce(model,'—') model, count(*)::int queries, coalesce(sum(in_tokens+out_tokens),0)::int tokens from usage_events where user_id = $1" + scope + " group by model order by tokens desc",
      args
    );
    const t = tot[0];
    const cost = byModel.reduce((a, m) => a + (m.tokens / 1000) * rate(m.model), 0);
    return NextResponse.json({
      queries: t.queries,
      tokens: t.intok + t.outtok,
      inTokens: t.intok,
      outTokens: t.outtok,
      estCost: Math.round(cost * 100) / 100,
      byModel: byModel.map((m) => ({ model: m.model, queries: m.queries, tokens: m.tokens, cost: Math.round((m.tokens / 1000) * rate(m.model) * 100) / 100 })),
    });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
