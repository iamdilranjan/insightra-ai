/* ============================================================
   Razorpay helper (India-native). Billing is OPTIONAL — if keys
   aren't set, razorpayEnabled() is false and the app falls back
   to the demo checkout.
   Env needed:
     RAZORPAY_KEY_ID
     RAZORPAY_KEY_SECRET
   Amounts are in paise (₹999 = 99900).
   ============================================================ */
import Razorpay from "razorpay";

// price per plan in paise (INR)
export const PLAN_AMOUNT = { pro: 99900, team: 249900 };
export const PLAN_LABEL = { pro: "Pro", team: "Team" };
export const CURRENCY = "INR";

export function razorpayEnabled() {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

let _rzp = null;
export function razorpay() {
  if (!razorpayEnabled()) throw new Error("Razorpay keys are not set");
  if (!_rzp) _rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  return _rzp;
}
