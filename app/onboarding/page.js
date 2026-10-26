"use client";

import { useState } from "react";
import Logo from "@/components/Logo";

const PLANS = [
  { key: "free", name: "Free", price: "$0", per: "forever", tagline: "Bring your own API key.",
    features: ["Up to 3 notebooks", "Core Studio: Mind Map, Flashcards, Quiz, Key Insights", "Cited, grounded answers", "Community support"] },
  { key: "pro", name: "Pro", price: "$12", per: "/ month", tagline: "For serious research & study.", highlight: true,
    features: ["Unlimited notebooks", "All 13 Studio tools", "Public share links + comments", "20 MB uploads · priority"] },
  { key: "team", name: "Team", price: "$29", per: "/ user · mo", tagline: "For teams that decide together.",
    features: ["Everything in Pro", "Shared workspaces & roles", "SSO + audit log", "Priority support"] },
];

export default function Onboarding() {
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  const choose = async (plan) => {
    if (busy) return;
    setBusy(plan);
    setErr("");
    try {
      const r = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
      if (r.status === 401) { window.location.href = "/login"; return; }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.message || d.error || "Could not set your plan. Try again.");
      // hard navigation — reliable across middleware / auth redirects
      window.location.href = "/home";
    } catch (e) {
      setErr(e.message || "Something went wrong.");
      setBusy("");
    }
  };

  return (
    <div className="ob-page">
      <div className="ob-brand"><span className="ob-logo"><Logo /></span><span className="ob-wordmark">Insight<span>ra</span></span></div>
      <div className="ob-hero">
        <h1>Choose your plan</h1>
        <p>Pick a plan to get started — you can change it any time. The Free plan uses your own API key, so your cost stays near zero.</p>
      </div>
      {err && <div className="ob-page-err"><i className="ti ti-alert-circle" /> {err}</div>}
      <div className="ob-plans">
        {PLANS.map((p) => (
          <div className={"ob-plan" + (p.highlight ? " featured" : "")} key={p.key}>
            {p.highlight && <span className="ob-plan-badge">Most popular</span>}
            <div className="ob-plan-name">{p.name}</div>
            <div className="ob-plan-price"><b>{p.price}</b> <span>{p.per}</span></div>
            <p className="ob-plan-tag">{p.tagline}</p>
            <button className={"ob-plan-cta" + (p.highlight ? " primary" : "")} onClick={() => choose(p.key)} disabled={!!busy}>
              {busy === p.key ? "Setting up…" : p.key === "free" ? "Start free" : `Choose ${p.name}`}
            </button>
            <ul className="ob-plan-feats">{p.features.map((f) => <li key={f}><i className="ti ti-check" /> {f}</li>)}</ul>
          </div>
        ))}
      </div>
      <p className="ob-page-note">Prices are illustrative for this showcase. Billing is not charged.</p>
    </div>
  );
}
