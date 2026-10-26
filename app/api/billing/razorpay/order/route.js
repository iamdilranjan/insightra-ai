import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { razorpayEnabled, razorpay, PLAN_AMOUNT, CURRENCY } from "@/lib/razorpay";
import { normalizePlan } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // not configured → tell the client to use the demo checkout
  if (!razorpayEnabled()) return NextResponse.json({ configured: false });

  try {
    const body = await req.json().catch(() => ({}));
    const plan = normalizePlan(body.plan);
    const amount = PLAN_AMOUNT[plan];
    if (plan === "free" || !amount) return NextResponse.json({ error: "bad_plan" }, { status: 400 });

    const order = await razorpay().orders.create({
      amount, currency: CURRENCY,
      receipt: `up_${s.uid.slice(0, 8)}_${plan}`,
      notes: { uid: s.uid, plan },
    });

    return NextResponse.json({
      configured: true,
      orderId: order.id,
      amount,
      currency: CURRENCY,
      keyId: process.env.RAZORPAY_KEY_ID,
      plan,
      email: s.email,
    });
  } catch (e) {
    return NextResponse.json({ error: "order_failed", message: e.message }, { status: 500 });
  }
}
