import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const COLS = "id, title, template, cover, source_count, reasoning_model, created_at, updated_at";

export async function GET(_req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const { rows } = await query(`select ${COLS} from notebooks where id = $1 and user_id = $2`, [params.id, s.uid]);
    if (!rows.length) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = await req.json().catch(() => ({}));
    const fields = [];
    const vals = [];
    let i = 1;
    if (typeof body.title === "string") { fields.push(`title = $${i++}`); vals.push(body.title); }
    if (Number.isInteger(body.source_count)) { fields.push(`source_count = $${i++}`); vals.push(body.source_count); }
    if (typeof body.reasoning_model === "string" || body.reasoning_model === null) { fields.push(`reasoning_model = $${i++}`); vals.push(body.reasoning_model || null); }
    if (!fields.length) return NextResponse.json({ error: "nothing to update" }, { status: 400 });
    fields.push("updated_at = now()");
    vals.push(params.id, s.uid);
    const { rows } = await query(
      `update notebooks set ${fields.join(", ")} where id = $${i++} and user_id = $${i} returning ${COLS}`,
      vals
    );
    if (!rows.length) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    await query("delete from notebooks where id = $1 and user_id = $2", [params.id, s.uid]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
