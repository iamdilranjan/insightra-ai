import LegalLayout from "@/components/LegalLayout";

export const metadata = { title: "Privacy Policy — Insightra" };

export default function Privacy() {
  return (
    <LegalLayout title="Privacy Policy" updated="29 July 2026">
      <p>This Policy explains what we collect, how we use it, and your choices. By using Insightra you agree to this Policy.</p>

      <h2>1. Information we collect</h2>
      <ul className="lg-list">
        <li><b>Account data</b> — your email address and a securely hashed password.</li>
        <li><b>Content</b> — documents and links you upload, and the questions you ask. These are chunked and embedded to power retrieval.</li>
        <li><b>Usage data</b> — queries, token estimates, and cost, to show your usage dashboard.</li>
        <li><b>API keys</b> — any third-party keys you add, stored encrypted at rest.</li>
        <li><b>Payment data</b> — handled entirely by our processor, Razorpay. We never see or store your card details.</li>
      </ul>

      <h2>2. How we use it</h2>
      <p>We use your data to provide the Service: index your documents, generate grounded answers and artifacts, show usage, process subscriptions, and secure your account. We do not sell your data.</p>

      <h2>3. Third-party services</h2>
      <p>To operate, we share the minimum necessary data with: your chosen <b>LLM provider</b> (e.g. Anthropic, Groq, Google) to generate answers; <b>Supabase</b> for database and storage; and <b>Razorpay</b> for payments. Each has its own privacy practices.</p>

      <h2>4. Data storage & security</h2>
      <p>Your data is stored in a Supabase-backed database scoped to your account. API keys are encrypted at rest. We apply reasonable technical measures, but no system is perfectly secure.</p>

      <h2>5. Data retention</h2>
      <p>We keep your data while your account is active. You can delete individual sources or notebooks at any time. On account deletion, your associated data is removed.</p>

      <h2>6. Your rights</h2>
      <p>You may access, correct, or delete your data, and export your notebooks. Contact us to exercise these rights.</p>

      <h2>7. Cookies</h2>
      <p>We use a single essential cookie to keep you signed in (a secure, httpOnly session token). We do not use advertising trackers.</p>

      <h2>8. Children</h2>
      <p>The Service is not intended for anyone under 18.</p>

      <h2>9. Changes</h2>
      <p>We may update this Policy; material changes will be posted here.</p>

      <h2>10. Contact</h2>
      <p>Privacy questions? Email <a href="mailto:support@insightra.app">support@insightra.app</a>.</p>

      <p className="lg-note">This is a template for a showcase project. Review with a qualified professional before relying on it in production.</p>
    </LegalLayout>
  );
}
