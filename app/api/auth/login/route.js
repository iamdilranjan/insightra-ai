import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { createSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { email, password } = await req.json().catch(() => ({}));
    const em = (email || "").trim().toLowerCase();
    const { rows } = await query("select id, email, password_hash from users where email = $1", [em]);
    const user = rows[0];
    const ok = user && (await bcrypt.compare(password || "", user.password_hash));
    if (!ok) return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    await createSession(user);
    return NextResponse.json({ id: user.id, email: user.email });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
