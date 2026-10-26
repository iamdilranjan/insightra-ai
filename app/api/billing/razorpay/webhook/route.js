import { NextResponse } from "next/server";
import crypto from "crypto";
import { query } from "@/lib/db";
import { razorpay } from "@/lib/razorpay";
import { normalizePlan } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/* Razorpay posts events here. Verify the signature against the raw
   body (HMAC-SHA256 with RAZORPAY_WEBHOOK_SECRET), then activate the
   plan from the order notes ({ uid, plan }). This is the reliable
   backstop — it fires even if the user closes the tab after paying.
   Dashboard: Settings → Webhooks → add <domain>/api/billing/razorpay/webhook
   Events: order.paid, payment.captured */
export async function POST(req) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "not_configured" }, { status: 400 });

  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature") || "";
  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  try {
    if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
      return NextResponse.json({ error: "bad_signature" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "bad_signature" }, { status: 400 });
  }

  try {
    const event = JSON.parse(raw);
    const p = event.payload || {};
    let notes = p.order?.entity?.notes || p.payment?.entity?.notes || null;

    // payment.captured may not carry the order notes → fetch the order
    if ((!notes || !notes.uid) && p.payment?.entity?.order_id) {
      try { const ord = await razorpay().orders.fetch(p.payment.entity.order_id); notes = ord?.notes || notes; } catch {}
    }

    if ((event.event === "order.paid" || event.event === "payment.captured") && notes?.uid) {
      const plan = normalizePlan(notes.plan || "pro");
      await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [notes.uid]);
      await query("update user_settings set plan = $1, plan_selected = true, updated_at = now() where user_id = $2", [plan, notes.uid]);
    }
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
