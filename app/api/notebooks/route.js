import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { templateDefaults } from "@/lib/templates";
import { notebookLimit, normalizePlan } from "@/lib/plans";

export const dynamic = "force-dynamic";

const COLS = "id, title, template, cover, source_count, created_at, updated_at";

// GET /api/notebooks — list (current user)
export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const { rows } = await query(
      `select ${COLS} from notebooks where user_id = $1 order by updated_at desc`,
      [s.uid]
    );
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// POST /api/notebooks — create { template }
export async function POST(req) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = await req.json().catch(() => ({}));
    const { rows: cntRows } = await query("select count(*)::int n from notebooks where user_id = $1", [s.uid]);
    const count = cntRows[0].n;

    // plan gating — Free is capped at 3 notebooks
    const { rows: setRows } = await query("select plan from user_settings where user_id = $1", [s.uid]);
    const plan = normalizePlan(setRows[0]?.plan);
    const limit = notebookLimit(plan);
    if (count >= limit) {
      return NextResponse.json({ error: "upgrade_required", message: `Free plan is limited to ${limit} notebooks. Upgrade to Pro for unlimited.` }, { status: 403 });
    }

    const d = templateDefaults(body.template, count);
    const { rows } = await query(
      `insert into notebooks (title, template, cover, user_id) values ($1, $2, $3, $4) returning ${COLS}`,
      [d.title, d.template, d.cover, s.uid]
    );
    return NextResponse.json(rows[0], { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
