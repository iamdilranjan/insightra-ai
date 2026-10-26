import { NextResponse } from "next/server";
import crypto from "crypto";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// idempotent: make sure the share_id column + unique index exist
async function ensureColumn() {
  await query("alter table notebooks add column if not exists share_id text");
  await query("create unique index if not exists notebooks_share_id_idx on notebooks(share_id)");
}

async function ownsNotebook(uid, nbId) {
  const { rows } = await query("select id, share_id from notebooks where id = $1 and user_id = $2", [nbId, uid]);
  return rows[0];
}

// POST — enable sharing (create a share_id if missing), return the token
export async function POST(_req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    await ensureColumn();
    const nb = await ownsNotebook(s.uid, params.id);
    if (!nb) return NextResponse.json({ error: "not found" }, { status: 404 });
    let token = nb.share_id;
    if (!token) {
      token = crypto.randomUUID().replace(/-/g, "").slice(0, 22);
      await query("update notebooks set share_id = $1 where id = $2", [token, params.id]);
    }
    return NextResponse.json({ share_id: token });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// DELETE — stop sharing
export async function DELETE(_req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    await ensureColumn();
    const nb = await ownsNotebook(s.uid, params.id);
    if (!nb) return NextResponse.json({ error: "not found" }, { status: 404 });
    await query("update notebooks set share_id = null where id = $1", [params.id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
