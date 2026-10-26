import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { createSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { email, password } = await req.json().catch(() => ({}));
    const em = (email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
    if (!password || password.length < 6) return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });

    const exists = await query("select id from users where email = $1", [em]);
    if (exists.rows.length) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await query("insert into users (email, password_hash) values ($1, $2) returning id, email", [em, hash]);
    await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [rows[0].id]);
    await createSession(rows[0]);
    return NextResponse.json({ id: rows[0].id, email: rows[0].email }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
