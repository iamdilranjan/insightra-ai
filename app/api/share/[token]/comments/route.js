import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function validToken(token) {
  const { rows } = await query("select id from notebooks where share_id = $1", [token]);
  return rows.length > 0;
}

export async function GET(_req, { params }) {
  try {
    const { rows } = await query(
      "select id, author, body, created_at from share_comments where token = $1 order by created_at asc limit 200",
      [params.token]
    );
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  try {
    if (!(await validToken(params.token))) return NextResponse.json({ error: "invalid link" }, { status: 404 });
    const b = await req.json().catch(() => ({}));
    const author = ((b.author || "").toString().slice(0, 60).trim()) || "Anonymous";
    const body = (b.body || "").toString().slice(0, 2000).trim();
    if (!body) return NextResponse.json({ error: "empty comment" }, { status: 400 });
    const { rows } = await query(
      "insert into share_comments (token, author, body) values ($1,$2,$3) returning id, author, body, created_at",
      [params.token, author, body]
    );
    return NextResponse.json(rows[0], { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
