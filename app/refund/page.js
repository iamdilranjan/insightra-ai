import LegalLayout from "@/components/LegalLayout";

export const metadata = { title: "Refund & Cancellation Policy — Insightra" };

export default function Refund() {
  return (
    <LegalLayout title="Refund & Cancellation Policy" updated="29 July 2026">
      <p>This Policy explains how subscriptions, cancellations, and refunds work for Insightra’s paid plans (Pro and Team).</p>

      <h2>1. Subscriptions</h2>
      <p>Paid plans are billed in advance on a recurring monthly basis through Razorpay. Your subscription renews automatically until you cancel.</p>

      <h2>2. Cancellation</h2>
      <p>You can cancel any time from your account settings or by emailing us. Cancellation stops future renewals. You keep access to paid features until the end of the current billing period; your plan then reverts to Free.</p>

      <h2>3. Refunds</h2>
      <ul className="lg-list">
        <li><b>7-day guarantee</b> — if you’re not satisfied, request a full refund within 7 days of your first payment.</li>
        <li>After 7 days, payments for the current billing period are generally non-refundable, since the Service is delivered digitally and immediately.</li>
        <li>Duplicate or accidental charges are refunded in full on request.</li>
      </ul>

      <h2>4. How to request a refund</h2>
      <p>Email <a href="mailto:support@insightra.app">support@insightra.app</a> with your account email and payment ID. Approved refunds are processed to the original payment method within 5–7 business days via Razorpay.</p>

      <h2>5. Failed payments</h2>
      <p>If a renewal payment fails, we may retry it. If it continues to fail, your plan will revert to Free.</p>

      <h2>6. Contact</h2>
      <p>Billing questions? Email <a href="mailto:support@insightra.app">support@insightra.app</a>.</p>

      <p className="lg-note">This is a template for a showcase project. Review with a qualified professional before relying on it in production.</p>
    </LegalLayout>
  );
}
