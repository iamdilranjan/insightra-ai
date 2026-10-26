import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { normalizePlan } from "@/lib/plans";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = await req.json().catch(() => ({}));
    const plan = normalizePlan(body.plan);
    // guard against a stale session pointing at a deleted user (FK would fail)
    const { rows: u } = await query("select id from users where id = $1", [s.uid]);
    if (!u.length) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [s.uid]);
    await query("update user_settings set plan = $1, plan_selected = true, updated_at = now() where user_id = $2", [plan, s.uid]);
    return NextResponse.json({ ok: true, plan });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
