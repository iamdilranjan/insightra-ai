/* ============================================================
   Stripe helper. Billing is OPTIONAL — if the keys aren't set,
   stripeEnabled() is false and the app falls back to the demo
   checkout. Never collect card data ourselves; Stripe's hosted
   Checkout does that (PCI compliant).
   Env needed:
     STRIPE_SECRET_KEY
     STRIPE_WEBHOOK_SECRET
     STRIPE_PRICE_PRO   (a recurring Price id, e.g. price_...)
     STRIPE_PRICE_TEAM
   ============================================================ */
import Stripe from "stripe";

export const PRICE_IDS = { pro: process.env.STRIPE_PRICE_PRO, team: process.env.STRIPE_PRICE_TEAM };

export function stripeEnabled() {
  return !!process.env.STRIPE_SECRET_KEY;
}

let _stripe = null;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  if (!_stripe) _stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  return _stripe;
}

export function priceForPlan(plan) {
  return PRICE_IDS[plan] || null;
}
