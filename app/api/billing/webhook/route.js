import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { query } from "@/lib/db";
import { normalizePlan } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Stripe posts events here. Verify the signature against the raw body,
// then activate / downgrade the plan. Configure the endpoint + secret in
// the Stripe dashboard (STRIPE_WEBHOOK_SECRET).
export async function POST(req) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "not configured" }, { status: 400 });

  const raw = await req.text();
  const sig = req.headers.get("stripe-signature");
  let event;
  try {
    event = stripe().webhooks.constructEvent(raw, sig, secret);
  } catch (e) {
    return NextResponse.json({ error: `signature verification failed: ${e.message}` }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const sess = event.data.object;
      const uid = sess.client_reference_id || sess.metadata?.uid;
      const plan = normalizePlan(sess.metadata?.plan || "pro");
      if (uid) {
        await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [uid]);
        await query(
          "update user_settings set plan = $1, plan_selected = true, stripe_customer_id = $2, updated_at = now() where user_id = $3",
          [plan, sess.customer || null, uid]
        );
      }
    } else if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object;
      if (sub.customer) {
        await query("update user_settings set plan = 'free', updated_at = now() where stripe_customer_id = $1", [sub.customer]);
      }
    }
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
