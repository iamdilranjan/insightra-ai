import Link from "next/link";
import Logo from "@/components/Logo";

export default function LegalLayout({ title, updated, children }) {
  return (
    <div className="lg-page">
      <header className="lg-topbar">
        <Link href="/" className="lg-brand">
          <span className="lg-logo"><Logo /></span>
          <span className="lg-wordmark">Insight<span>ra</span></span>
        </Link>
        <Link href="/home" className="lg-cta">Open app <i className="ti ti-arrow-right" /></Link>
      </header>
      <main className="lg-main">
        <span className="lg-eyebrow">Legal</span>
        <h1>{title}</h1>
        {updated && <p className="lg-updated">Last updated: {updated}</p>}
        <div className="lg-body">{children}</div>
        <div className="lg-foot">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/refund">Refund</Link>
          <a href="mailto:support@insightra.app">Contact</a>
        </div>
      </main>
    </div>
  );
}
