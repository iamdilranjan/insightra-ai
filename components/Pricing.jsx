"use client";
import { useState } from "react";
import Link from "next/link";

const PLANS = [
  {
    name: "Starter", tagline: "For trying it out", monthly: 0,
    features: ["3 notebooks", "20 sources total", "Core agentic pipeline", "All 6 studio tools", "Community support"],
    cta: "Get started", highlight: false,
  },
  {
    name: "Pro", tagline: "For power users", monthly: 19,
    features: ["Unlimited notebooks", "500 sources", "Priority agent + web fallback", "Website URL scraping", "Semantic (pgvector) search", "Email support"],
    cta: "Start Pro", highlight: true,
  },
  {
    name: "Team", tagline: "For organisations", monthly: 49,
    features: ["Everything in Pro", "Shared workspaces", "SSO & role controls", "Higher rate limits", "Dedicated success manager"],
    cta: "Talk to sales", highlight: false,
  },
];

export default function Pricing() {
  const [yearly, setYearly] = useState(false);
  const price = (m) => (m === 0 ? "0" : yearly ? Math.round(m * 10 / 12) : m);

  return (
    <div className="sx-pricing">
      <div className="sx-toggle">
        <button className={!yearly ? "on" : ""} onClick={() => setYearly(false)}>Monthly</button>
        <button className={yearly ? "on" : ""} onClick={() => setYearly(true)}>Yearly <span className="sx-save">−17%</span></button>
      </div>

      <div className="sx-plans">
        {PLANS.map((p) => (
          <div className={"sx-plan" + (p.highlight ? " hot" : "")} key={p.name}>
            {p.highlight && <span className="sx-plan-tag">Most popular</span>}
            <div className="sx-plan-name">{p.name}</div>
            <div className="sx-plan-tagline">{p.tagline}</div>
            <div className="sx-plan-price">
              <span className="sx-plan-cur">$</span>
              <span className="sx-plan-num">{price(p.monthly)}</span>
              <span className="sx-plan-per">/mo</span>
            </div>
            <div className="sx-plan-bill">{p.monthly === 0 ? "Free forever" : yearly ? "billed annually" : "billed monthly"}</div>
            <Link href="/home" className={"sx-btn " + (p.highlight ? "sx-btn-primary" : "sx-btn-ghost") + " sx-btn-block"}>{p.cta}</Link>
            <ul className="sx-plan-feats">
              {p.features.map((f) => (
                <li key={f}><i className="ti ti-check" /> {f}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
