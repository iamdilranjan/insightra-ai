"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/Logo";

export default function Auth({ mode }) {
  const isLogin = mode === "login";
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/home";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${isLogin ? "login" : "register"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setErr(data.error || "Something went wrong."); setBusy(false); return; }
      // new users must pick a plan; returning users skip if they already have
      let dest = "/onboarding";
      if (isLogin) {
        try { const me = await fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()); if (me.user?.planSelected) dest = next; } catch {}
      }
      router.replace(dest);
      router.refresh();
    } catch {
      setErr("Network error — please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="au">
      <div className="au-card">
        <a href="/" className="au-brand">
          <span className="au-brand-mark"><Logo /></span>
          <span className="au-brand-text">Insight<span>ra</span></span>
        </a>

        <h1>{isLogin ? "Welcome back" : "Create your account"}</h1>
        <p className="au-sub">{isLogin ? "Log in to your notebooks." : "Sign up free — no credit card needed."}</p>

        <form onSubmit={submit} className="au-form">
          <label className="au-field">
            <span>Email</span>
            <input type="email" autoComplete="email" required placeholder="you@company.com"
              className="au-input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="au-field">
            <span>Password</span>
            <div className="au-pw">
              <input type={show ? "text" : "password"} autoComplete={isLogin ? "current-password" : "new-password"} required
                placeholder={isLogin ? "Your password" : "At least 6 characters"} minLength={6}
                className="au-input" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="au-eye" onClick={() => setShow((v) => !v)} tabIndex={-1}>
                <i className={"ti " + (show ? "ti-eye-off" : "ti-eye")} />
              </button>
            </div>
          </label>

          {err && <div className="au-err"><i className="ti ti-alert-circle" /> {err}</div>}

          <button type="submit" className="au-submit" disabled={busy}>
            {busy ? <><i className="ti ti-loader-2 nb-spin" /> Please wait…</> : isLogin ? "Log in" : "Create account"}
          </button>
        </form>

        <div className="au-switch">
          {isLogin ? (
            <>New here? <Link href="/register">Create an account</Link></>
          ) : (
            <>Already have an account? <Link href="/login">Log in</Link></>
          )}
        </div>
      </div>

      <div className="au-foot">A showcase by LedgerLabs · grounded, cited answers</div>
    </div>
  );
}
