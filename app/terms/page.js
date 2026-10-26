import LegalLayout from "@/components/LegalLayout";

export const metadata = { title: "Terms & Conditions — Insightra" };

export default function Terms() {
  return (
    <LegalLayout title="Terms & Conditions" updated="29 July 2026">
      <p>These Terms govern your use of Insightra (“the Service”), operated by LedgerLabs (“we”, “us”). By creating an account or using the Service, you agree to these Terms.</p>

      <h2>1. Eligibility & accounts</h2>
      <p>You must be at least 18 years old and provide accurate account information. You are responsible for keeping your credentials secure and for all activity under your account.</p>

      <h2>2. Use of the Service</h2>
      <p>Insightra lets you upload documents and generate grounded, cited answers and study artifacts. You retain ownership of the content you upload. You grant us a limited licence to process your content solely to provide the Service to you.</p>

      <h2>3. Acceptable use</h2>
      <p>You agree not to: upload content you have no right to use; attempt to breach security or rate limits; use the Service for unlawful, harmful, or infringing purposes; or resell the Service without permission.</p>

      <h2>4. Your API keys</h2>
      <p>Some features require your own third-party API keys (e.g. Anthropic, Groq, Google). You are responsible for those keys and any charges they incur. Keys are stored encrypted and used only to serve your requests.</p>

      <h2>5. Plans & billing</h2>
      <p>Paid plans (Pro, Team) are billed on a recurring basis through our payment processor, Razorpay. By subscribing you authorise recurring charges until you cancel. Prices may change with prior notice. See our <a href="/refund">Refund &amp; Cancellation Policy</a>.</p>

      <h2>6. Intellectual property</h2>
      <p>The Service, its software, and branding are our property. These Terms do not grant you any rights in our intellectual property except the right to use the Service.</p>

      <h2>7. Disclaimer</h2>
      <p>The Service and AI-generated outputs are provided “as is”, without warranties of any kind. AI outputs may contain errors — verify important information against your sources. We do not provide legal, financial, or professional advice.</p>

      <h2>8. Limitation of liability</h2>
      <p>To the maximum extent permitted by law, we are not liable for any indirect, incidental, or consequential damages, or for loss of data or profits, arising from your use of the Service. Our total liability is limited to the amount you paid in the preceding three months.</p>

      <h2>9. Termination</h2>
      <p>You may stop using the Service at any time. We may suspend or terminate accounts that violate these Terms. On termination, your right to use the Service ends.</p>

      <h2>10. Changes</h2>
      <p>We may update these Terms from time to time. Continued use after changes constitutes acceptance.</p>

      <h2>11. Governing law</h2>
      <p>These Terms are governed by the laws of India. Disputes are subject to the exclusive jurisdiction of the courts of India.</p>

      <h2>12. Contact</h2>
      <p>Questions? Email <a href="mailto:support@insightra.app">support@insightra.app</a>.</p>

      <p className="lg-note">This is a template for a showcase project. Review with a qualified lawyer before relying on it in production.</p>
    </LegalLayout>
  );
}
