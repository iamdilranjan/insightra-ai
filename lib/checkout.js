"use client";

/* Client-side billing flow. Tries Razorpay Checkout; if billing
   isn't configured on the server, calls onDemo() so the caller can
   show the demo modal. */

function loadScript(src) {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve(true);
    const el = document.createElement("script");
    el.src = src;
    el.onload = () => resolve(true);
    el.onerror = () => resolve(false);
    document.body.appendChild(el);
  });
}

export async function startCheckout(plan, { onSuccess, onDemo, onError, onCancel } = {}) {
  let d;
  try {
    const r = await fetch("/api/billing/razorpay/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
    d = await r.json();
  } catch { return onDemo?.(); }

  if (!d || !d.configured) return onDemo?.(); // billing not set up → demo checkout

  const ok = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
  if (!ok || !window.Razorpay) return onError?.("Could not load the payment gateway.");

  const rzp = new window.Razorpay({
    key: d.keyId,
    order_id: d.orderId,
    amount: d.amount,
    currency: d.currency,
    name: "Insightra",
    description: `${plan.charAt(0).toUpperCase() + plan.slice(1)} plan`,
    prefill: { email: d.email || "" },
    theme: { color: "#16150f" },
    handler: async (resp) => {
      try {
        const v = await fetch("/api/billing/razorpay/verify", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...resp, plan }),
        }).then((x) => x.json());
        if (v.ok) onSuccess?.(v.plan); else onError?.("Payment could not be verified.");
      } catch { onError?.("Payment verification failed."); }
    },
    modal: { ondismiss: () => onCancel?.() },
  });
  rzp.open();
}
