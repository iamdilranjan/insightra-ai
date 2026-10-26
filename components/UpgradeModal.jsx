"use client";

import { useState } from "react";

const TIERS = {
  pro: { name: "Pro", price: 12, per: "/ month", blurb: "Unlimited notebooks · all 13 Studio tools · share links" },
  team: { name: "Team", price: 29, per: "/ user · mo", blurb: "Everything in Pro · shared workspaces · SSO · audit log" },
};

const fmtCard = (v) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
const fmtExp = (v) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d; };

/* Demo checkout modal. Simulates a card payment, then upgrades the plan.
   Clearly test-mode — no real charge is made (this is a showcase). */
export default function UpgradeModal({ open, initial = "pro", onClose, onDone }) {
  const [tier, setTier] = useState(initial);
  const [name, setName] = useState("");
  const [card, setCard] = useState("");
  const [exp, setExp] = useState("");
  const [cvc, setCvc] = useState("");
  const [stage, setStage] = useState("form"); // form | processing | done
  if (!open) return null;

  const t = TIERS[tier];
  const valid = name.trim() && card.replace(/\s/g, "").length >= 12 && exp.length === 5 && cvc.length >= 3;

  const pay = async () => {
    if (!valid || stage !== "form") return;
    setStage("processing");
    try {
      // simulate gateway latency, then activate the plan
      await new Promise((r) => setTimeout(r, 1300));
      const res = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: tier }) });
      if (!res.ok) throw new Error();
      setStage("done");
      setTimeout(() => { onDone?.(tier); }, 900);
    } catch {
      setStage("form");
    }
  };

  return (
    <div className="pay-overlay" onClick={() => stage !== "processing" && onClose?.()}>
      <div className="pay" onClick={(e) => e.stopPropagation()}>
        {stage === "done" ? (
          <div className="pay-done">
            <span className="pay-done-ic"><i className="ti ti-circle-check-filled" /></span>
            <h2>You're on {t.name} 🎉</h2>
            <p>Everything is unlocked. Enjoy!</p>
          </div>
        ) : (
          <>
            <button className="pay-close" onClick={() => onClose?.()} disabled={stage === "processing"}><i className="ti ti-x" /></button>
            <div className="pay-head">
              <span className="pay-tag"><i className="ti ti-lock" /> Test mode — no real charge</span>
              <h2>Upgrade to {t.name}</h2>
              <div className="pay-price"><b>${t.price}</b> <span>{t.per}</span></div>
              <p className="pay-blurb">{t.blurb}</p>
            </div>

            <div className="pay-tiers">
              {Object.entries(TIERS).map(([k, v]) => (
                <button key={k} className={"pay-tier" + (tier === k ? " on" : "")} onClick={() => setTier(k)} disabled={stage === "processing"}>
                  <span>{v.name}</span><b>${v.price}</b>
                </button>
              ))}
            </div>

            <div className="pay-form">
              <label className="pay-field">
                <span>Cardholder name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" disabled={stage === "processing"} />
              </label>
              <label className="pay-field">
                <span>Card number</span>
                <div className="pay-card-in"><i className="ti ti-credit-card" /><input value={card} onChange={(e) => setCard(fmtCard(e.target.value))} placeholder="4242 4242 4242 4242" inputMode="numeric" disabled={stage === "processing"} /></div>
              </label>
              <div className="pay-row">
                <label className="pay-field"><span>Expiry</span><input value={exp} onChange={(e) => setExp(fmtExp(e.target.value))} placeholder="MM/YY" inputMode="numeric" disabled={stage === "processing"} /></label>
                <label className="pay-field"><span>CVC</span><input value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="123" inputMode="numeric" disabled={stage === "processing"} /></label>
              </div>
            </div>

            <button className="pay-btn" onClick={pay} disabled={!valid || stage === "processing"}>
              {stage === "processing" ? <><i className="ti ti-loader-2 nb-spin" /> Processing…</> : <><i className="ti ti-lock" /> Pay ${t.price} · Upgrade</>}
            </button>
            <p className="pay-note">Demo checkout — use any details (e.g. 4242 4242 4242 4242). Nothing is charged.</p>
          </>
        )}
      </div>
    </div>
  );
}
