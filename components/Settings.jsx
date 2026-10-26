"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import Toaster, { toast } from "@/components/Toast";
import UpgradeModal from "@/components/UpgradeModal";
import { startCheckout } from "@/lib/checkout";

const PLAN_INFO = {
  free: { label: "Free", blurb: "Up to 3 notebooks · 4 core Studio tools", pill: "free" },
  pro: { label: "Pro", blurb: "Unlimited notebooks · all 13 Studio tools · share links", pill: "pro" },
  team: { label: "Team", blurb: "Everything in Pro · shared workspaces · SSO · audit log", pill: "team" },
};

const REASONING_MODELS = [
  { id: "claude-opus-4-8", name: "Claude Opus 4.8", provider: "Anthropic", note: "Most capable reasoning" },
  { id: "claude-sonnet-5", name: "Claude Sonnet 5", provider: "Anthropic", note: "Balanced speed & quality" },
  { id: "claude-haiku-4-5-20251001", name: "Claude Haiku 4.5", provider: "Anthropic", note: "Fast & cheap" },
  { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B", provider: "Groq", note: "Blazing fast", free: true },
  { id: "llama-3.1-8b-instant", name: "Llama 3.1 8B", provider: "Groq", note: "Fastest, lightweight", free: true },
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", provider: "Google", note: "Fast, long context", free: true },
  { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash", provider: "Google", note: "Generous free tier", free: true },
];
const UTILITY_MODELS = REASONING_MODELS;

const PROVIDERS = [
  { key: "anthropicKey", field: "anthropic", label: "Anthropic API key", ph: "sk-ant-…", hint: "Powers Claude models (reasoning & generation)." },
  { key: "groqKey", field: "groq", label: "Groq API key", ph: "gsk_…", free: true, hint: "Free & extremely fast — runs the Llama models." },
  { key: "googleKey", field: "google", label: "Google AI (Gemini) key", ph: "AIza…", free: true, hint: "Free tier — runs the Gemini models." },
  { key: "openaiKey", field: "openai", label: "OpenAI API key", ph: "sk-…", hint: "Optional — used for embeddings during ingestion." },
  { key: "tavilyKey", field: "tavily", label: "Tavily API key", ph: "tvly-…", hint: "Optional — powers the web-search fallback." },
];

export default function Settings() {
  const [s, setS] = useState(null);
  const [keyInputs, setKeyInputs] = useState({ anthropicKey: "", openaiKey: "", tavilyKey: "", groqKey: "", googleKey: "" });
  const [reveal, setReveal] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [plan, setPlan] = useState("free");
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" }).then((r) => r.json()).then(setS);
    fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()).then((d) => setPlan(d.user?.plan || "free"));
  }, []);

  const startUpgrade = () => startCheckout("pro", {
    onSuccess: (p) => { setPlan(p); toast(`You're on ${PLAN_INFO[p]?.label || p} — everything unlocked 🎉`, "success"); },
    onDemo: () => setUpgradeOpen(true),
    onError: (m) => toast(m || "Payment failed — please try again.", "error"),
  });

  const set = (patch) => { setS((p) => ({ ...p, ...patch })); setSaved(false); };

  const save = async () => {
    setSaving(true);
    const body = {
      reasoningModel: s.reasoningModel, utilityModel: s.utilityModel,
      temperature: Number(s.temperature), maxTokens: Number(s.maxTokens),
      topK: Number(s.topK), hybridSearch: s.hybridSearch, webFallback: s.webFallback,
      reflection: s.reflection, maxLoops: Number(s.maxLoops),
    };
    for (const k of ["anthropicKey", "openaiKey", "tavilyKey", "groqKey", "googleKey"]) if (keyInputs[k].trim()) body[k] = keyInputs[k].trim();
    await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    // refresh masked keys
    const fresh = await (await fetch("/api/settings", { cache: "no-store" })).json();
    setS(fresh);
    setKeyInputs({ anthropicKey: "", openaiKey: "", tavilyKey: "", groqKey: "", googleKey: "" });
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  if (!s) return (
    <div className="st">
      <header className="nb-topbar">
        <div className="nb-topbar-left"><a href="/" className="nb-brand"><span className="nb-brand-mark"><Logo /></span><span className="nb-brand-text">Insight<span>ra</span></span></a></div>
      </header>
      <div className="st-body">
        <div className="sk sk-title" /><div className="sk sk-sub" />
        {[0, 1, 2].map((i) => (
          <div className="st-section" key={i}>
            <div className="sk sk-h2" />
            <div className="sk sk-row" /><div className="sk sk-row" /><div className="sk sk-row short" />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="st">
      <header className="nb-topbar">
        <div className="nb-topbar-left">
          <Link href="/home" className="nb-back" title="Back"><i className="ti ti-chevron-left" /></Link>
          <a href="/" className="nb-brand"><span className="nb-brand-mark"><Logo /></span><span className="nb-brand-text">Insight<span>ra</span></span></a>
        </div>
        <div className="nb-topbar-right">
          <button className="btn btn-primary btn-sm st-save" onClick={save} disabled={saving}>
            <i className={"ti " + (saving ? "ti-loader-2 nb-spin" : saved ? "ti-check" : "ti-device-floppy")} /> {saving ? "Saving…" : saved ? "Saved" : "Save changes"}
          </button>
        </div>
      </header>

      <div className="st-body">
        <div className="st-hero">
          <h1>Settings</h1>
          <p>Manage your plan, connect your models, and tune how the agent answers.</p>
        </div>

        {/* Billing / Plan */}
        <section className="st-section">
          <div className="st-section-head"><i className="ti ti-rosette-discount-check" /><div><h2>Plan &amp; billing</h2><p>Your current subscription.</p></div></div>
          <div className="st-plan">
            <div className="st-plan-info">
              <div className="st-plan-name">{PLAN_INFO[plan]?.label || "Free"} <span className={"nb-plan-pill " + (PLAN_INFO[plan]?.pill || "free")}>{plan}</span></div>
              <div className="st-plan-blurb">{PLAN_INFO[plan]?.blurb}</div>
            </div>
            {plan === "free" ? (
              <button className="st-upgrade-btn" onClick={startUpgrade}><i className="ti ti-arrow-up-right" /> Upgrade to Pro</button>
            ) : (
              <span className="st-plan-active"><i className="ti ti-circle-check-filled" /> Active</span>
            )}
          </div>
          <p className="st-help">{plan === "free" ? "Upgrade for unlimited notebooks and all Studio tools. Billed monthly via Razorpay — cancel anytime." : "Thanks for supporting Insightra. Manage or cancel from your billing email receipt."}</p>
        </section>

        {/* API keys */}
        <section className="st-section">
          <div className="st-section-head"><i className="ti ti-key" /><div><h2>Providers &amp; API keys</h2><p>Keys are stored server-side and never shown again in full.</p></div></div>
          {PROVIDERS.map((p) => {
            const info = s.keys?.[p.field] || {};
            return (
              <div className="st-field" key={p.key}>
                <label>{p.label} {p.free && <span className="st-free">free</span>} {info.set && <span className="st-ok"><i className="ti ti-circle-check-filled" /> saved</span>}</label>
                <div className="st-key-input">
                  <input
                    type={reveal[p.key] ? "text" : "password"}
                    className="form-control"
                    placeholder={info.set ? info.hint : p.ph}
                    value={keyInputs[p.key]}
                    onChange={(e) => { setKeyInputs((k) => ({ ...k, [p.key]: e.target.value })); setSaved(false); }}
                  />
                  <button className="btn btn-icon nb-icon-btn" type="button" onClick={() => setReveal((r) => ({ ...r, [p.key]: !r[p.key] }))}>
                    <i className={"ti " + (reveal[p.key] ? "ti-eye-off" : "ti-eye")} />
                  </button>
                </div>
                <span className="st-help">{p.hint}{info.set ? " Leave blank to keep the current key." : ""}</span>
              </div>
            );
          })}
        </section>

        {/* Models */}
        <section className="st-section">
          <div className="st-section-head"><i className="ti ti-cpu" /><div><h2>Models</h2><p>Which Claude models the agent uses, and how it generates.</p></div></div>

          <div className="st-field">
            <label>Reasoning model</label>
            <div className="st-model-grid">
              {REASONING_MODELS.map((m) => (
                <button key={m.id} className={"st-model" + (s.reasoningModel === m.id ? " on" : "")} onClick={() => set({ reasoningModel: m.id })}>
                  <span className="st-model-top"><span className="st-model-name">{m.name}</span>{m.free && <span className="st-free">free</span>}</span>
                  <span className="st-model-prov">{m.provider}</span>
                  <span className="st-model-note">{m.note}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="st-field">
            <label>Utility model <span className="st-sub">grading & cheap steps</span></label>
            <select className="form-select" value={s.utilityModel} onChange={(e) => set({ utilityModel: e.target.value })}>
              {UTILITY_MODELS.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.provider}{m.free ? " (free)" : ""}</option>)}
            </select>
          </div>

          <div className="st-row2">
            <div className="st-field">
              <label>Temperature <span className="st-val">{Number(s.temperature).toFixed(2)}</span></label>
              <input type="range" min="0" max="1" step="0.05" value={s.temperature} onChange={(e) => set({ temperature: e.target.value })} className="st-range" />
            </div>
            <div className="st-field">
              <label>Max tokens</label>
              <input type="number" min="256" max="8192" step="128" className="form-control" value={s.maxTokens} onChange={(e) => set({ maxTokens: e.target.value })} />
            </div>
          </div>
        </section>

        {/* Retrieval & agent */}
        <section className="st-section">
          <div className="st-section-head"><i className="ti ti-adjustments" /><div><h2>Retrieval &amp; agent</h2><p>Control the retrieval depth and the self-correction loop.</p></div></div>

          <div className="st-row2">
            <div className="st-field">
              <label>Chunks retrieved (top-K) <span className="st-val">{s.topK}</span></label>
              <input type="range" min="1" max="20" step="1" value={s.topK} onChange={(e) => set({ topK: e.target.value })} className="st-range" />
            </div>
            <div className="st-field">
              <label>Max reflection loops</label>
              <input type="number" min="0" max="5" step="1" className="form-control" value={s.maxLoops} onChange={(e) => set({ maxLoops: e.target.value })} />
            </div>
          </div>

          {[
            { k: "hybridSearch", label: "Hybrid search", desc: "Combine semantic (vector) + keyword (BM25) retrieval." },
            { k: "webFallback", label: "Web-search fallback", desc: "Search the web when local context is weak." },
            { k: "reflection", label: "Reflection loop", desc: "Check the answer is grounded and retry if not." },
          ].map((t) => (
            <div className="st-toggle-row" key={t.k}>
              <div><div className="st-toggle-label">{t.label}</div><div className="st-toggle-desc">{t.desc}</div></div>
              <button className={"st-switch" + (s[t.k] ? " on" : "")} onClick={() => set({ [t.k]: !s[t.k] })} role="switch" aria-checked={s[t.k]}><span /></button>
            </div>
          ))}
        </section>

        <div className="st-footer">
          <button className="btn btn-primary st-save" onClick={save} disabled={saving}>
            <i className={"ti " + (saving ? "ti-loader-2 nb-spin" : saved ? "ti-check" : "ti-device-floppy")} /> {saving ? "Saving…" : saved ? "Saved" : "Save changes"}
          </button>
        </div>
      </div>

      <UpgradeModal open={upgradeOpen} initial="pro" onClose={() => setUpgradeOpen(false)} onDone={(p) => { setPlan(p); setUpgradeOpen(false); toast(`You're on ${PLAN_INFO[p]?.label || p} — everything unlocked 🎉`, "success"); }} />
      <Toaster />
    </div>
  );
}
