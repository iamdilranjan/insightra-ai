import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function owns(uid, nbId) {
  const { rows } = await query("select id from notebooks where id = $1 and user_id = $2", [nbId, uid]);
  return rows.length > 0;
}

// GET — chat history for a notebook
export async function GET(_req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await owns(s.uid, params.id))) return NextResponse.json({ error: "not found" }, { status: 404 });
  const { rows } = await query(
    "select id, role, content, sources, trace from messages where notebook_id = $1 order by created_at",
    [params.id]
  );
  return NextResponse.json(rows);
}

// POST — append one turn: { messages: [{role, content, sources, trace}] }
export async function POST(req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await owns(s.uid, params.id))) return NextResponse.json({ error: "not found" }, { status: 404 });
  try {
    const body = await req.json().catch(() => ({}));
    const msgs = Array.isArray(body.messages) ? body.messages : [];
    for (const m of msgs) {
      await query(
        "insert into messages (notebook_id, user_id, role, content, sources, trace) values ($1,$2,$3,$4,$5,$6)",
        [params.id, s.uid, m.role === "assistant" ? "assistant" : "user", m.content || "", JSON.stringify(m.sources || []), JSON.stringify(m.trace || [])]
      );
    }
    await query("update notebooks set updated_at = now() where id = $1", [params.id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// DELETE — clear chat history
export async function DELETE(_req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await query("delete from messages where notebook_id = $1 and user_id = $2", [params.id, s.uid]);
  return NextResponse.json({ ok: true });
}
