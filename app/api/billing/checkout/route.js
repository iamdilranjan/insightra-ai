import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { stripeEnabled, stripe, priceForPlan } from "@/lib/stripe";
import { normalizePlan } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Stripe not configured → tell the client to use the demo checkout
  if (!stripeEnabled()) return NextResponse.json({ configured: false });

  try {
    const body = await req.json().catch(() => ({}));
    const plan = normalizePlan(body.plan);
    const price = priceForPlan(plan);
    if (plan === "free" || !price) return NextResponse.json({ error: "bad_plan", message: "No paid price configured for that plan." }, { status: 400 });

    const origin = new URL(req.url).origin;
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      client_reference_id: s.uid,
      customer_email: s.email,
      metadata: { uid: s.uid, plan },
      success_url: `${origin}/home?upgraded=${plan}`,
      cancel_url: `${origin}/home?upgrade=cancelled`,
      allow_promotion_codes: true,
    });
    return NextResponse.json({ configured: true, url: session.url });
  } catch (e) {
    return NextResponse.json({ error: "checkout_failed", message: e.message }, { status: 500 });
  }
}
