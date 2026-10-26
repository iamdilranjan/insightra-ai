"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { listNotebooks, createNotebook, deleteNotebook, relativeTime, TEMPLATES } from "@/lib/store";
import Logo from "@/components/Logo";
import Toaster, { toast } from "@/components/Toast";
import UpgradeModal from "@/components/UpgradeModal";
import { startCheckout } from "@/lib/checkout";
import { renderMarkdown } from "@/lib/md";

export default function Home() {
  const router = useRouter();
  const [notebooks, setNotebooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [theme, setTheme] = useState("light");
  const [email, setEmail] = useState("");
  const [userMenu, setUserMenu] = useState(false);
  const [plan, setPlan] = useState("free");
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  // ask across all notebooks (global RAG)
  const [gq, setGq] = useState("");
  const [gAns, setGAns] = useState(null);
  const [gBusy, setGBusy] = useState(false);
  const [gErr, setGErr] = useState("");
  const fmtAns = (t) => renderMarkdown((t || "").trim());
  const askAll = async (e) => {
    e.preventDefault();
    const q = gq.trim();
    if (!q || gBusy) return;
    setGBusy(true); setGErr(""); setGAns(null);
    try {
      const r = await fetch("/api/ask-all", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || d.error || "Search failed");
      setGAns(d);
    } catch (err) { setGErr(err.message); } finally { setGBusy(false); }
  };

  const [usage, setUsage] = useState(null);
  useEffect(() => {
    listNotebooks().then((n) => { setNotebooks(n); setLoading(false); });
    fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()).then((d) => {
      setEmail(d.user?.email || "");
      setPlan(d.user?.plan || "free");
      if (d.user && !d.user.planSelected) router.replace("/onboarding");
    });
    fetch("/api/usage", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => d && !d.error && setUsage(d)).catch(() => {});
    const saved = localStorage.getItem("nb-theme");
    if (saved) setTheme(saved);

    // returning from Stripe Checkout
    try {
      const q = new URLSearchParams(window.location.search);
      if (q.get("upgraded")) {
        const p = q.get("upgraded");
        setTimeout(() => { setPlan(p); toast(`You're on ${p.charAt(0).toUpperCase() + p.slice(1)} — everything unlocked 🎉`, "success"); }, 300);
        // re-check the real plan once the webhook has landed
        setTimeout(() => fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()).then((d) => d.user?.plan && setPlan(d.user.plan)), 2500);
        window.history.replaceState({}, "", "/home");
      } else if (q.get("upgrade") === "cancelled") {
        toast("Checkout cancelled — no changes made.", "info");
        window.history.replaceState({}, "", "/home");
      }
    } catch {}
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };
  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    try { localStorage.setItem("nb-theme", theme); } catch {}
  }, [theme]);

  const openNew = async (template) => {
    if (creating) return;
    setCreating(true);
    try {
      const nb = await createNotebook({ template });
      router.push(`/n/${nb.id}`);
    } catch (err) {
      setCreating(false);
      toast(err.message || "Could not create notebook", "info");
    }
  };

  const startUpgrade = () => {
    setUserMenu(false);
    startCheckout("pro", {
      onSuccess: (p) => { setPlan(p); toast(`You're on ${p.charAt(0).toUpperCase() + p.slice(1)} — everything unlocked 🎉`, "success"); },
      onDemo: () => setUpgradeOpen(true),
      onError: (m) => toast(m || "Payment failed — please try again.", "error"),
    });
  };
  const upgradePlan = async (target) => {
    try {
      const r = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: target }) });
      if (!r.ok) throw new Error();
      setPlan(target);
      setUserMenu(false);
      toast(`Upgraded to ${target.charAt(0).toUpperCase() + target.slice(1)} — everything unlocked 🎉`, "success");
    } catch { toast("Upgrade failed — please try again.", "error"); }
  };

  const remove = async (e, id) => {
    e.stopPropagation();
    setNotebooks((prev) => prev.filter((n) => n.id !== id));
    await deleteNotebook(id);
  };

  return (
    <div className="hm">
      {/* Topbar */}
      <header className="nb-topbar">
        <div className="nb-topbar-left">
          <a href="/" className="nb-brand">
            <span className="nb-brand-mark"><Logo /></span>
            <span className="nb-brand-text">Insight<span>ra</span></span>
          </a>
        </div>
        <div className="nb-topbar-right">
          <div className="nb-usermenu">
            <button className="nb-user" onClick={() => setUserMenu((v) => !v)} aria-expanded={userMenu} title="Account">
              <span className="nb-avatar">{(email[0] || "U").toUpperCase()}</span>
            </button>
            {userMenu && (
              <>
                <div className="nb-cmodel-scrim" onClick={() => setUserMenu(false)} />
                <div className="nb-usermenu-pop" role="menu">
                  <div className="nb-usermenu-head">
                    <span className="nb-usermenu-avatar">{(email[0] || "U").toUpperCase()}</span>
                    <div className="nb-usermenu-id">
                      <span className="nb-usermenu-label">Signed in as</span>
                      <span className="nb-usermenu-email" title={email}>{email || "…"}</span>
                    </div>
                    <span className={"nb-plan-pill " + plan}>{plan}</span>
                  </div>
                  {plan === "free" && (
                    <>
                      <div className="nb-usermenu-sep" />
                      <button className="nb-usermenu-item upgrade" onClick={startUpgrade}><i className="ti ti-rosette-discount-check" /> Upgrade to Pro <span className="nb-up-arrow"><i className="ti ti-arrow-up-right" /></span></button>
                    </>
                  )}
                  <div className="nb-usermenu-sep" />
                  <a className="nb-usermenu-item" href="/settings"><i className="ti ti-settings" /> Settings</a>
                  <div className="nb-usermenu-sep" />
                  <button className="nb-usermenu-item danger" onClick={logout}><i className="ti ti-logout" /> Sign out</button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="hm-body">
        {/* Heading */}
        <div className="hm-hero">
          <h1>Notebooks</h1>
          <p>Search across everything you've saved, or open a notebook to work in it.</p>
        </div>

        {/* Ask across all notebooks */}
        <form className="hm-ask" onSubmit={askAll}>
          <i className="ti ti-search hm-ask-ic" />
          <input className="hm-ask-input" placeholder="Ask a question across all your notebooks…" value={gq} onChange={(e) => setGq(e.target.value)} />
          <button className="hm-ask-btn" disabled={!gq.trim() || gBusy}>
            {gBusy ? <><i className="ti ti-loader-2 nb-spin" /> Searching…</> : <>Search</>}
          </button>
        </form>
        {gErr && <div className="hm-ask-err"><i className="ti ti-alert-circle" /> {gErr}</div>}
        {gAns && (
          <div className="hm-ask-result">
            <div className="hm-ask-answer" dangerouslySetInnerHTML={{ __html: fmtAns(gAns.answer) }} />
            {gAns.sources?.length > 0 && (
              <div className="hm-ask-sources">
                <span className="hm-ask-sources-label">Sources</span>
                {gAns.sources.map((sc) => (
                  <button key={sc.n} className="hm-ask-src" onClick={() => sc.nb_id && router.push(`/n/${sc.nb_id}`)}>
                    <span className="num">[{sc.n}]</span> {sc.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Notebooks grid */}
        <div className="hm-section-head hm-section-head-row">
          <div>
            <h2>Your notebooks</h2>
            <p>{notebooks.length ? `${notebooks.length} notebook${notebooks.length === 1 ? "" : "s"}` : "Start your first notebook below."}</p>
          </div>
        </div>
        <div className="hm-grid">
          <button className="hm-create" onClick={() => openNew("blank")} disabled={creating}>
            <span className="hm-create-icon"><i className={"ti " + (creating ? "ti-loader-2 nb-spin" : "ti-plus")} /></span>
            <span className="hm-create-text">{creating ? "Creating…" : "Create new notebook"}</span>
          </button>

          {loading && [0, 1, 2].map((k) => <div key={"sk" + k} className="hm-card hm-skeleton" />)}

          {notebooks.map((nb) => (
            <div key={nb.id} className="hm-card" onClick={() => router.push(`/n/${nb.id}`)}>
              <div className={"hm-card-cover cover-" + nb.cover}>
                <i className="ti ti-book-2" />
                <button className="hm-card-del" onClick={(e) => remove(e, nb.id)} title="Delete"><i className="ti ti-trash" /></button>
              </div>
              <div className="hm-card-body">
                <div className="hm-card-title" title={nb.title}>{nb.title}</div>
                <div className="hm-card-meta">
                  <span><i className="ti ti-files" /> {nb.sourceCount} source{nb.sourceCount === 1 ? "" : "s"}</span>
                  <span>{relativeTime(nb.updatedAt)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Templates */}
        <div className="hm-section-head">
          <h2>Start from a template</h2>
          <p>Pre-tuned notebooks for common workflows.</p>
        </div>
        <div className="hm-templates">
          {TEMPLATES.filter((t) => t.key !== "blank").map((t) => (
            <button key={t.key} className="hm-template" onClick={() => openNew(t.key)}>
              <span className="hm-template-icon"><i className={"ti " + t.icon} /></span>
              <span className="hm-template-title">{t.title}</span>
              <span className="hm-template-desc">{t.desc}</span>
            </button>
          ))}
        </div>

        {/* Usage dashboard */}
        <div className="hm-section-head" style={{ marginTop: "50px" }}>
          <h2>Usage</h2>
          <p>Estimated tokens &amp; cost across your notebooks.</p>
        </div>
        <div className="hm-usage">
          <div className="hm-usage-stats">
            <div className="hm-stat"><span className="hm-stat-num">{usage?.queries ?? 0}</span><span className="hm-stat-label">queries</span></div>
            <div className="hm-stat"><span className="hm-stat-num">{((usage?.tokens ?? 0) / 1000).toFixed(1)}k</span><span className="hm-stat-label">tokens (est.)</span></div>
            <div className="hm-stat"><span className="hm-stat-num">${(usage?.estCost ?? 0).toFixed(2)}</span><span className="hm-stat-label">est. cost</span></div>
            <div className="hm-stat"><span className="hm-stat-num">{usage?.byModel?.length ?? 0}</span><span className="hm-stat-label">models used</span></div>
          </div>
          {usage?.byModel?.length ? (
            <div className="hm-usage-models">
              {usage.byModel.map((m) => (
                <div className="hm-usage-row" key={m.model}>
                  <span className="hm-usage-model">{m.model}</span>
                  <span className="hm-usage-q">{m.queries} queries</span>
                  <span className="hm-usage-t">{(m.tokens / 1000).toFixed(1)}k tokens</span>
                  <span className="hm-usage-c">${m.cost.toFixed(2)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="hm-usage-empty">No usage yet — ask a question in a notebook and it’ll show up here.</div>
          )}
        </div>
      </div>
      <UpgradeModal open={upgradeOpen} initial="pro" onClose={() => setUpgradeOpen(false)} onDone={(p) => { setPlan(p); setUpgradeOpen(false); toast(`You're on ${p.charAt(0).toUpperCase() + p.slice(1)} — everything unlocked 🎉`, "success"); }} />
      <Toaster />
    </div>
  );
}
