import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { normalizePlan } from "@/lib/plans";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ user: null });
  let plan = "free";
  let planSelected = false;
  try {
    const { rows } = await query("select plan, plan_selected from user_settings where user_id = $1", [s.uid]);
    if (rows[0]) { plan = normalizePlan(rows[0].plan); planSelected = !!rows[0].plan_selected; }
  } catch {}
  return NextResponse.json({ user: { id: s.uid, email: s.email, plan, planSelected } });
}
