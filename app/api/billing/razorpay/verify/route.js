import { NextResponse } from "next/server";
import crypto from "crypto";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { normalizePlan } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return NextResponse.json({ error: "not_configured" }, { status: 400 });

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = await req.json();
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "missing_fields" }, { status: 400 });
    }

    // verify the payment signature (HMAC-SHA256 of "order_id|payment_id")
    const expected = crypto.createHmac("sha256", secret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
    const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));
    if (!ok) return NextResponse.json({ error: "bad_signature" }, { status: 400 });

    const p = normalizePlan(plan);
    await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [s.uid]);
    await query("update user_settings set plan = $1, plan_selected = true, updated_at = now() where user_id = $2", [p, s.uid]);
    return NextResponse.json({ ok: true, plan: p });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
