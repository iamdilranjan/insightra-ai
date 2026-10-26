"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as AgentAPI from "@/lib/agentApi";
import MindMap from "@/components/MindMap";
import Flashcards from "@/components/Flashcards";
import QuizTable from "@/components/QuizTable";
import Infographic from "@/components/Infographic";
import Report from "@/components/Report";
import Insights from "@/components/Insights";
import AudioOverview from "@/components/AudioOverview";
import Comparison from "@/components/Comparison";
import Contradictions from "@/components/Contradictions";
import Debate from "@/components/Debate";
import KnowledgeGraph from "@/components/KnowledgeGraph";
import Interview from "@/components/Interview";
import Comic from "@/components/Comic";
import Logo from "@/components/Logo";
import Toaster, { toast } from "@/components/Toast";
import { FREE_TOOLS } from "@/lib/plans";
import UpgradeModal from "@/components/UpgradeModal";
import { startCheckout } from "@/lib/checkout";
import { getNotebook, updateNotebook } from "@/lib/store";

/* ---------------- helpers ---------------- */
const uid = () => "id" + Math.random().toString(36).slice(2, 9);
const extOf = (name) => (name.split(".").pop() || "txt").toLowerCase();
const fmtSize = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB");
const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const FEATURES = [
  { key: "audio", icon: "ti-headphones", title: "Audio Overview", desc: "Two-host podcast recap", star: true, tint: "#e9f4ef", ink: "#3f9b78" },
  { key: "mindmap", icon: "ti-sitemap", title: "Mind Map", desc: "Visual map of key concepts", star: true, tint: "#efecfb", ink: "#6d5ecf" },
  { key: "report", icon: "ti-report", title: "Report", desc: "Structured analyst brief", tint: "#fbeee9", ink: "#cf6a4e" },
  { key: "flashcards", icon: "ti-cards", title: "Flashcards", desc: "Flip-card study deck", star: true, tint: "#fbeef1", ink: "#cf5f89" },
  { key: "quiz", icon: "ti-list-check", title: "Quiz", desc: "Test yourself — table format", tint: "#eaf1fb", ink: "#3f74c9" },
  { key: "infographic", icon: "ti-chart-donut", title: "Infographic", desc: "Key facts, visualized", tint: "#f5ecfa", ink: "#9a5fc4" },
  { key: "insights", icon: "ti-bulb", title: "Key Insights", desc: "Top takeaways", tint: "#faf2e3", ink: "#c08a2e" },
  { key: "compare", icon: "ti-arrows-diff", title: "Compare", desc: "Two documents side by side", tint: "#eef0f3", ink: "#5f6b7a" },
  { key: "contradiction", icon: "ti-scale", title: "Contradictions", desc: "Where your sources disagree", tint: "#fdeee9", ink: "#cf5b3a" },
  { key: "debate", icon: "ti-messages", title: "Debate", desc: "Two agents argue it out", tint: "#f4ecfb", ink: "#8b5cc4" },
  { key: "knowledgegraph", icon: "ti-affiliate", title: "Knowledge Graph", desc: "Entities & how they connect", tint: "#e9f4f0", ink: "#2f8f74" },
  { key: "interview", icon: "ti-microphone", title: "Interview", desc: "Interview your source, first-person", tint: "#eaf1fb", ink: "#3f74c9" },
  { key: "comic", icon: "ti-mood-smile", title: "Comic", desc: "Turn it into a storyboard", tint: "#faf2e3", ink: "#c08a2e" },
];
const WIDE_ARTIFACTS = ["mindmap", "infographic", "quiz", "report", "compare", "contradiction", "debate", "knowledgegraph", "comic"];
// analytical artifacts that render INLINE in the chat thread (not a modal)
const INLINE_ARTIFACTS = new Set(["contradiction", "debate", "knowledgegraph", "interview"]);
const INLINE_PROMPT = {
  contradiction: "Find where my sources disagree",
  debate: "Debate the key question from my sources",
  knowledgegraph: "Map the entities across my sources",
  interview: "Interview my source",
};
// fun "Explain as…" quick prompts (reuse the chat pipeline)
const EXPLAIN_STYLES = [
  { key: "eli5", label: "Explain like I'm 5", icon: "ti-baby-carriage", prompt: "Explain the key points of my sources like I'm 5 — simple words and one friendly analogy." },
  { key: "tweet", label: "As a tweet thread", icon: "ti-brand-x", prompt: "Explain my sources as a punchy tweet thread — 4-6 short numbered tweets with a hook and emojis." },
  { key: "meme", label: "As memes", icon: "ti-mood-crazy-happy", prompt: "Explain the main ideas of my sources as 3-4 funny meme captions — each a setup and a punchline." },
  { key: "rap", label: "As a rap", icon: "ti-microphone-2", prompt: "Explain my sources as a short 8-12 line rap with rhymes and rhythm — keep the facts accurate." },
];
const MODELS = [
  { id: "claude-opus-4-8", name: "Claude Opus 4.8" },
  { id: "claude-sonnet-5", name: "Claude Sonnet 5" },
  { id: "claude-haiku-4-5-20251001", name: "Claude Haiku 4.5" },
  { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B (Groq)" },
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash" },
];
const FEATURE_TITLE = Object.fromEntries(FEATURES.map((f) => [f.key, f.title]));

export default function Notebook({ notebookId }) {
  const [title, setTitle] = useState("Untitled notebook");
  const [sources, setSources] = useState([]);
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [theme, setTheme] = useState("light");
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [sourcesHidden, setSourcesHidden] = useState(false); // compact left sidebar: sources + features
  const [studioHidden, setStudioHidden] = useState(true); // right panel hidden by default — Studio lives in the chat's Create bar
  const [nbModel, setNbModel] = useState(""); // per-notebook model override ("" = account default)
  const [modelMenu, setModelMenu] = useState(false);
  const [usage, setUsage] = useState(null); // { queries, tokens, estCost, byModel } for this notebook
  const [usageOpen, setUsageOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [toolsMenu, setToolsMenu] = useState(false);
  const [explainMenu, setExplainMenu] = useState(false);
  const [selAsk, setSelAsk] = useState(null); // { text, x, y } highlight-to-ask popover
  const [briefing, setBriefing] = useState(null); // { loading | data | error } auto-briefing
  const refreshUsage = useCallback(() => {
    if (!notebookId) return;
    fetch(`/api/usage?nb=${notebookId}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => d && !d.error && setUsage(d)).catch(() => {});
  }, [notebookId]);
  const [dragging, setDragging] = useState(false);
  const [artifact, setArtifact] = useState(null); // {open, loading, type, data}
  const [generated, setGenerated] = useState([]); // persisted library of generated artifacts
  const [userEmail, setUserEmail] = useState("");
  const [plan, setPlan] = useState("free");
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [citePreview, setCitePreview] = useState(null); // {n, label, snippet}
  const [share, setShare] = useState(null); // {open, id, busy, copied}

  // first-run onboarding (upload / scrape a source before chatting)
  const [onboard, setOnboard] = useState(false);
  const [onboardTab, setOnboardTab] = useState("upload");
  const [urlInput, setUrlInput] = useState("");
  const [urlBusy, setUrlBusy] = useState(false);
  const [urlErr, setUrlErr] = useState("");
  const [srcLoaded, setSrcLoaded] = useState(false);
  const [msgLoaded, setMsgLoaded] = useState(false);
  const onboardSeen = useRef(false);

  const chatScrollRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const artifactRef = useRef(null);

  const downloadArtifact = async () => {
    if (!artifactRef.current) return;
    try {
      const { toPng } = await import("html-to-image");
      const url = await toPng(artifactRef.current, { pixelRatio: 2, backgroundColor: theme === "dark" ? "#16181a" : "#ffffff", style: { padding: "8px" } });
      const a = document.createElement("a");
      a.href = url;
      a.download = `${artifact?.type || "artifact"}.png`;
      a.click();
    } catch (e) { toast("Couldn't export image: " + e.message, "error"); }
  };

  const selectedSources = sources.filter((s) => s.selected && s.status === "ready");
  const selectedCount = sources.filter((s) => s.selected).length;
  const allSelected = sources.length > 0 && selectedCount === sources.length;

  /* ---------------- lock body scroll on notebook route ---------------- */
  useEffect(() => {
    document.body.classList.add("nb-lock");
    return () => document.body.classList.remove("nb-lock");
  }, []);

  /* ---------------- current user ---------------- */
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()).then((d) => { setUserEmail(d.user?.email || ""); setPlan(d.user?.plan || "free"); });
  }, []);
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  const changeModel = (val) => {
    setNbModel(val);
    if (notebookId) fetch(`/api/notebooks/${notebookId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reasoning_model: val || null }) }).catch(() => {});
  };

  /* ---------------- load notebook record ---------------- */
  useEffect(() => {
    if (!notebookId) return;
    let alive = true;
    getNotebook(notebookId).then((nb) => { if (alive && nb) { setTitle(nb.title); setNbModel(nb.reasoning_model || ""); } });
    refreshUsage();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notebookId]);

  // live-refresh usage while the popup is open
  useEffect(() => {
    if (!usageOpen) return;
    const t = setInterval(refreshUsage, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usageOpen, notebookId]);

  // auto-briefing — generated once per source-set, cached, shown on the empty welcome
  useEffect(() => {
    if (!notebookId || messages.length > 0) return;
    const ready = sources.filter((s) => s.status === "ready");
    if (!ready.length) { setBriefing(null); return; }
    const sig = ready.map((s) => s.id).sort().join(",");
    try {
      const raw = localStorage.getItem(`nb-brief-${notebookId}`);
      if (raw) { const c = JSON.parse(raw); if (c.sig === sig && c.data) { setBriefing({ data: c.data }); return; } }
    } catch {}
    let alive = true;
    setBriefing({ loading: true });
    fetch(`/api/notebooks/${notebookId}/studio`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "briefing", source_ids: ready.map((s) => s.id) }) })
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        if (d && d.kind === "briefing") { try { localStorage.setItem(`nb-brief-${notebookId}`, JSON.stringify({ sig, data: d })); } catch {} setBriefing({ data: d }); }
        else setBriefing({ error: d?.message || "" });
      })
      .catch(() => alive && setBriefing({ error: "" }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notebookId, sources, messages.length]);


  const titleTimer = useRef(null);
  const saveTitle = (v) => {
    setTitle(v);
    if (!notebookId) return;
    clearTimeout(titleTimer.current);
    titleTimer.current = setTimeout(() => updateNotebook(notebookId, { title: v }), 500);
  };

  /* keep source count in sync with the dashboard (debounced) */
  const readyCount = sources.filter((s) => s.status === "ready").length;
  useEffect(() => {
    if (!notebookId) return;
    const t = setTimeout(() => updateNotebook(notebookId, { sourceCount: readyCount }), 400);
    return () => clearTimeout(t);
  }, [readyCount, notebookId]);

  /* ---------------- theme ---------------- */
  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("nb-theme") : null;
    if (saved) setTheme(saved);
  }, []);
  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    try { localStorage.setItem("nb-theme", theme); } catch (_) {}
  }, [theme]);

  const scrollChat = useCallback(() => {
    requestAnimationFrame(() => {
      const s = chatScrollRef.current;
      if (s) s.scrollTop = s.scrollHeight;
    });
  }, []);
  useEffect(scrollChat, [messages, scrollChat]);

  /* ---------------- sources (real upload to Supabase-backed RAG) ---------------- */
  useEffect(() => {
    if (!notebookId) return;
    fetch(`/api/notebooks/${notebookId}/sources`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        setSources(
          (Array.isArray(rows) ? rows : []).map((d) => ({
            id: d.id, name: d.name, type: d.type, size: d.size, chunks: d.chunk_count, status: "ready", selected: true,
          }))
        );
        setSrcLoaded(true);
      })
      .catch(() => setSrcLoaded(true));
  }, [notebookId]);

  // load saved chat history
  useEffect(() => {
    if (!notebookId) return;
    fetch(`/api/notebooks/${notebookId}/messages`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        setMessages(
          (Array.isArray(rows) ? rows : []).map((m) => ({
            id: m.id, role: m.role, text: m.content, sources: m.sources || [],
            trace: (m.trace || []).map((t, ti) => ({ ...t, id: t.id || `t${m.id}-${ti}`, status: "done" })), traceStatus: "done", traceOpen: false,
          }))
        );
        setMsgLoaded(true);
      })
      .catch(() => setMsgLoaded(true));
  }, [notebookId]);

  // show the onboarding modal once, for a fresh notebook (no sources, no chat yet)
  useEffect(() => {
    if (srcLoaded && msgLoaded && !onboardSeen.current && sources.length === 0 && messages.length === 0) {
      onboardSeen.current = true;
      setOnboard(true);
    }
  }, [srcLoaded, msgLoaded, sources.length, messages.length]);

  const addFiles = useCallback(async (fileList) => {
    for (const file of fileList) {
      const tmpId = uid();
      setSources((prev) => [...prev, { id: tmpId, name: file.name, type: extOf(file.name), size: file.size, chunks: 0, status: "processing", selected: true }]);
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch(`/api/notebooks/${notebookId}/sources`, { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Upload failed");
        setSources((prev) => prev.map((s) => (s.id === tmpId ? { id: data.id, name: data.name, type: data.type, size: data.size, chunks: data.chunk_count, status: "ready", selected: true } : s)));
      } catch (e) {
        setSources((prev) => prev.filter((s) => s.id !== tmpId));
        toast(`Couldn't add ${file.name}: ${e.message}`, "error");
      }
    }
  }, [notebookId]);

  const addUrl = useCallback(async (raw) => {
    const u = (raw ?? "").trim();
    if (!u || urlBusy) return;
    setUrlBusy(true); setUrlErr("");
    const tmpId = uid();
    const label = u.replace(/^https?:\/\//i, "").replace(/^www\./, "").slice(0, 48);
    setSources((prev) => [...prev, { id: tmpId, name: label, type: "url", size: 0, chunks: 0, status: "processing", selected: true }]);
    try {
      const res = await fetch(`/api/notebooks/${notebookId}/scrape`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: u }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't scrape that page.");
      setSources((prev) => prev.map((s) => (s.id === tmpId ? { id: data.id, name: data.name, type: data.type, size: data.size, chunks: data.chunk_count, status: "ready", selected: true } : s)));
      setUrlInput("");
    } catch (e) {
      setSources((prev) => prev.filter((s) => s.id !== tmpId));
      setUrlErr(e.message);
    } finally {
      setUrlBusy(false);
    }
  }, [notebookId, urlBusy]);

  const toggleSource = (id) => setSources((p) => p.map((s) => (s.id === id ? { ...s, selected: !s.selected } : s)));
  const deleteSource = (id) => {
    setSources((p) => p.filter((s) => s.id !== id));
    if (notebookId) fetch(`/api/notebooks/${notebookId}/sources?sid=${id}`, { method: "DELETE" }).catch(() => {});
  };
  const toggleAll = (c) => setSources((p) => p.map((s) => ({ ...s, selected: c })));
  const onDrop = (e) => { e.preventDefault(); setDragging(false); if (e.dataTransfer?.files?.length) addFiles([...e.dataTransfer.files]); };

  /* ---------------- composer ---------------- */
  const autoGrow = () => {
    const t = inputRef.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = Math.min(t.scrollHeight, 160) + "px";
  };

  const patchMsg = (id, patch) =>
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...(typeof patch === "function" ? patch(m) : patch) } : m)));

  const send = useCallback(async (text) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;

    setBusy(true);
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";

    const aId = uid();
    setMessages((prev) => [
      ...prev,
      { id: uid(), role: "user", text: escapeHtml(q) },
      { id: aId, role: "assistant", text: "", sources: [], trace: [], traceStatus: "running", traceOpen: true },
    ]);

    // capture final values for persistence
    const aTrace = [];
    let aText = "";
    let aSources = [];

    try {
      await AgentAPI.run(q, selectedSources, {
        onStep: (step) => {
          const sid = uid();
          aTrace.push({ id: sid, status: "running", ...step });
          patchMsg(aId, (m) => ({ trace: [...m.trace, { id: sid, status: "running", tags: [], ...step }] }));
          return sid;
        },
        onStepDone: (sid, patch) => {
          const t = aTrace.find((x) => x.id === sid);
          if (t) Object.assign(t, { status: "done" }, patch);
          patchMsg(aId, (m) => ({ trace: m.trace.map((s) => (s.id === sid ? { ...s, status: "done", ...patch } : s)) }));
        },
        onAnswer: (html, srcs) => {
          aText = html;
          if (srcs) aSources = srcs;
          patchMsg(aId, (m) => ({ text: html, sources: srcs ?? m.sources }));
          scrollChat();
        },
      }, notebookId);
      patchMsg(aId, { traceStatus: "done", traceOpen: false });

      // persist the turn (user + assistant) so it survives reloads
      if (notebookId) {
        const trace = aTrace.map(({ icon, label, detail }) => ({ icon, label, detail }));
        fetch(`/api/notebooks/${notebookId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: [{ role: "user", content: escapeHtml(q) }, { role: "assistant", content: aText, sources: aSources, trace }] }),
        }).catch(() => {});
      }
    } catch (err) {
      patchMsg(aId, {
        traceStatus: "error",
        text: `<p class="text-danger"><i class="ti ti-alert-circle"></i> ${escapeHtml(err.message || "Something went wrong.")}</p>`,
      });
    } finally {
      setBusy(false);
      refreshUsage();
    }
  }, [input, busy, selectedSources, scrollChat, notebookId, refreshUsage]);

  const onKeyDown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };
  const toggleTrace = (id) => patchMsg(id, (m) => ({ traceOpen: !m.traceOpen }));

  // click a [n] citation in the answer → open the cited passage
  const onCiteClick = (e, msgSources) => {
    const a = e.target.closest(".nb-cite");
    if (!a) return;
    e.preventDefault();
    const n = parseInt(a.textContent, 10);
    const src = (msgSources || []).find((s) => s.n === n);
    if (src && src.snippet) setCitePreview(src);
  };

  /* ---------------- studio artifacts ---------------- */
  const openArtifact = async (feature) => {
    if (feature.soon) return;
    setArtifact({ open: true, loading: true, type: feature.key, data: null, error: null });
    try {
      const data = await AgentAPI.generateArtifact(feature.key, selectedSources, notebookId);
      // save to the persistent library, tagged with the sources it was built from
      const item = { id: uid(), type: feature.key, title: feature.title, data, sourceNames: selectedSources.map((s) => s.name), at: Date.now() };
      persistGen((prev) => [item, ...prev]);
      setArtifact((a) => (a && a.type === feature.key ? { ...a, loading: false, data, savedId: item.id } : a));
    } catch (e) {
      setArtifact((a) => (a && a.type === feature.key ? { ...a, loading: false, error: e.message } : a));
    }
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
  const startUpgrade = () => {
    setUserMenu(false);
    startCheckout("pro", {
      onSuccess: (p) => { setPlan(p); toast(`You're on ${p.charAt(0).toUpperCase() + p.slice(1)} — everything unlocked 🎉`, "success"); },
      onDemo: () => setUpgradeOpen(true),
      onError: (m) => toast(m || "Payment failed — please try again.", "error"),
    });
  };
  const isLocked = (key) => plan === "free" && !FREE_TOOLS.has(key);
  const launchFeature = (f) => {
    if (f.soon) return;
    if (isLocked(f.key)) { toast(`“${f.title}” is a Pro tool — upgrade to unlock it.`, "info"); return; }
    if (INLINE_ARTIFACTS.has(f.key)) runInline(f); else openArtifact(f);
  };

  const openSaved = (item) => {
    if (INLINE_ARTIFACTS.has(item.type)) {
      setMessages((prev) => [...prev, { id: uid(), role: "assistant", artifact: item.data, artifactType: item.type, artifactTitle: item.title, trace: [], traceStatus: "done" }]);
      scrollChat();
      return;
    }
    setArtifact({ open: true, loading: false, type: item.type, data: item.data, error: null, savedId: item.id });
  };

  // run an analytical artifact INLINE in the chat thread
  const runInline = async (feature) => {
    if (feature.soon || busy) return;
    const aId = uid();
    setMessages((prev) => [
      ...prev,
      { id: uid(), role: "user", text: escapeHtml(INLINE_PROMPT[feature.key] || feature.title) },
      { id: aId, role: "assistant", artifactType: feature.key, artifactTitle: feature.title, artifactLoading: true, trace: [], traceStatus: "running" },
    ]);
    setBusy(true);
    scrollChat();
    try {
      const data = await AgentAPI.generateArtifact(feature.key, selectedSources, notebookId);
      const item = { id: uid(), type: feature.key, title: feature.title, data, sourceNames: selectedSources.map((s) => s.name), at: Date.now() };
      persistGen((prev) => [item, ...prev]);
      patchMsg(aId, { artifact: data, artifactLoading: false, traceStatus: "done" });
    } catch (e) {
      patchMsg(aId, { artifactLoading: false, traceStatus: "error", text: `<p class="text-danger"><i class="ti ti-alert-circle"></i> ${escapeHtml(e.message || "Could not generate")}</p>` });
    } finally {
      setBusy(false);
      scrollChat();
      refreshUsage();
    }
  };
  const removeGenerated = (id) => persistGen((prev) => prev.filter((x) => x.id !== id));
  const closeArtifact = () => setArtifact(null);

  // update state + write localStorage together (avoids mount-race overwrites)
  const persistGen = (updater) => {
    setGenerated((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try { if (notebookId) localStorage.setItem(`nb-artifacts-${notebookId}`, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  // load the persisted library on notebook change (read-only — never writes)
  useEffect(() => {
    if (!notebookId) { setGenerated([]); return; }
    try { const raw = localStorage.getItem(`nb-artifacts-${notebookId}`); setGenerated(raw ? JSON.parse(raw) : []); }
    catch { setGenerated([]); }
  }, [notebookId]);

  const copyAnswer = async (html) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html || "";
    const text = (tmp.textContent || "").trim();
    try { await navigator.clipboard.writeText(text); toast("Answer copied", "success"); }
    catch { toast("Couldn't copy to clipboard", "error"); }
  };

  /* ---------------- export notebook as Markdown ---------------- */
  const htmlToMd = (html) =>
    (html || "")
      .replace(/<a class="nb-cite"[^>]*>(\d+)<\/a>/g, "[$1]")
      .replace(/<strong>(.*?)<\/strong>/g, "**$1**")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/<\/p>/g, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
      .replace(/\n{3,}/g, "\n\n").trim();

  const exportNotebook = () => {
    const lines = [`# ${title || "Notebook"}`, ""];
    if (sources.length) {
      lines.push("## Sources", "");
      sources.forEach((s) => lines.push(`- ${s.name}${s.chunks ? ` (${s.chunks} chunks)` : ""}`));
      lines.push("");
    }
    lines.push("## Conversation", "");
    messages.forEach((m) => {
      if (m.role === "user") lines.push(`### You`, "", htmlToMd(m.text), "");
      else {
        lines.push(`### Insightra`, "", htmlToMd(m.text), "");
        if (m.sources?.length) { lines.push("**Sources:** " + m.sources.map((s) => `[${s.n}] ${s.label}`).join(" · "), ""); }
      }
    });
    lines.push("---", `_Exported from Insightra · ${new Date().toISOString().slice(0, 10)}_`);
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(title || "notebook").replace(/[^\w-]+/g, "-").toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  /* ---------------- share (public read-only link) ---------------- */
  const openShare = async () => {
    setShare({ open: true, busy: true, id: null, copied: false });
    try {
      const res = await fetch(`/api/notebooks/${notebookId}/share`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't create link");
      setShare({ open: true, busy: false, id: data.share_id, copied: false });
    } catch (e) {
      setShare({ open: true, busy: false, id: null, error: e.message });
    }
  };
  const stopShare = async () => {
    setShare((s) => ({ ...s, busy: true }));
    try { await fetch(`/api/notebooks/${notebookId}/share`, { method: "DELETE" }); } catch {}
    setShare(null);
  };
  const shareUrl = share?.id ? `${typeof window !== "undefined" ? window.location.origin : ""}/share/${share.id}` : "";
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setShare((s) => ({ ...s, copied: true })); setTimeout(() => setShare((s) => (s ? { ...s, copied: false } : s)), 1800); } catch {}
  };

  /* ==================================================== */
  return (
    <div className="notebook-app">
      {/* ---------- TOP BAR ---------- */}
      <header className="nb-topbar">
        <div className="nb-topbar-left">
          <Link href="/home" className="nb-back" title="Back to notebooks"><i className="ti ti-chevron-left" /></Link>
          <Link href="/" className="nb-brand">
            <span className="nb-brand-mark"><Logo /></span>
            <span className="nb-brand-text">Insight<span>ra</span></span>
          </Link>
          <div className="nb-title-wrap">
            <input className="nb-title-input" value={title} onChange={(e) => saveTitle(e.target.value)} aria-label="Notebook title" />
            <span className="nb-title-meta">Auto-saved</span>
          </div>
        </div>
        <div className="nb-topbar-right">
          <button className="btn btn-icon btn-sm nb-icon-btn" onClick={openShare} title="Share notebook"><i className="ti ti-share" /></button>
          {/* mobile panel openers */}
          <button className="btn btn-icon btn-sm nb-icon-btn nb-mobile-only" onClick={() => setSourcesOpen(true)} title="Sources"><i className="ti ti-files" /></button>
          <button className="btn btn-icon btn-sm nb-icon-btn nb-mobile-only" onClick={() => setStudioOpen(true)} title="Studio"><i className="ti ti-wand" /></button>
          <div className="nb-usermenu">
            <button className="nb-user" onClick={() => setUserMenu((v) => !v)} aria-expanded={userMenu} title="Account">
              <span className="nb-avatar">{(userEmail[0] || "U").toUpperCase()}</span>
            </button>
            {userMenu && (
              <>
                <div className="nb-cmodel-scrim" onClick={() => setUserMenu(false)} />
                <div className="nb-usermenu-pop" role="menu">
                  <div className="nb-usermenu-head">
                    <span className="nb-usermenu-avatar">{(userEmail[0] || "U").toUpperCase()}</span>
                    <div className="nb-usermenu-id">
                      <span className="nb-usermenu-label">Signed in as</span>
                      <span className="nb-usermenu-email" title={userEmail}>{userEmail || "…"}</span>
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
                  <a className="nb-usermenu-item" href="/home"><i className="ti ti-layout-grid" /> My notebooks</a>
                  <a className="nb-usermenu-item" href="/settings"><i className="ti ti-settings" /> Settings</a>
                  <button className="nb-usermenu-item" onClick={() => { setUserMenu(false); exportNotebook(); }}><i className="ti ti-download" /> Export as Markdown</button>
                  <div className="nb-usermenu-sep" />
                  <button className="nb-usermenu-item danger" onClick={logout}><i className="ti ti-logout" /> Sign out</button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ---------- MAIN ---------- */}
      <main className="nb-main hide-studio">
        {/* LEFT SIDEBAR — sources + features */}
        <aside className={"nb-panel nb-sources" + (sourcesOpen ? " open" : "")}>
          <div className="nb-panel-head">
            <div className="nb-panel-title"><i className="ti ti-files" /><span>Sources</span><span className="nb-badge">{sources.length}</span></div>
            <button className="btn btn-icon btn-xs nb-icon-btn nb-mobile-only" onClick={() => setSourcesOpen(false)}><i className="ti ti-x" /></button>
          </div>
          <div
            className={"nb-panel-body" + (dragging ? " nb-drop-hot" : "")}
            onDragEnter={(e) => { e.preventDefault(); setDragging(true); }}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={(e) => { e.preventDefault(); setDragging(false); }}
            onDrop={onDrop}
          >
            <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt,.csv,.md" multiple hidden onChange={(e) => { addFiles([...e.target.files]); e.target.value = ""; }} />

            {/* add source — opens the upload/link modal */}
            <button className="nb-add-btn" onClick={() => setOnboard(true)}>
              <i className="ti ti-plus" /> Add source
            </button>

            {sources.length === 0 ? (
              <div className="nb-up-empty">
                <img src="/brand/empty-sources.png" alt="" aria-hidden="true" />
                <p>No sources yet.<br />Upload a file or add a link to get started.</p>
              </div>
            ) : (
              <>
                <div className="nb-sec-label"><span>Sources</span><span className="nb-sec-count">{selectedCount}/{sources.length} used</span></div>
                <ul className="nb-source-list">
                  {sources.map((s) => (
                    <li
                      key={s.id}
                      className={"nb-src2" + (s.selected ? " on" : "") + (s.status === "processing" ? " busy" : "")}
                      onClick={() => s.status !== "processing" && toggleSource(s.id)}
                      title={s.selected ? "Included in answers — tap to exclude" : "Excluded — tap to include"}
                    >
                      <span className="nb-src2-dot" aria-hidden="true" />
                      <span className={"nb-source-icon " + AgentAPI.typeClass(s.type)}><i className={"ti " + AgentAPI.ICONS[AgentAPI.typeClass(s.type)]} /></span>
                      <span className="nb-source-meta">
                        <span className="nb-source-name" title={s.name}>{s.name}</span>
                        <span className="nb-source-sub">
                          {s.status === "processing"
                            ? <span className="nb-source-status"><i className="ti ti-loader-2 nb-spin" /> Processing…</span>
                            : <span className="nb-source-status">{s.chunks} chunks · {fmtSize(s.size)}</span>}
                        </span>
                      </span>
                      <button className="nb-source-del" onClick={(e) => { e.stopPropagation(); deleteSource(s.id); }} title="Remove"><i className="ti ti-trash" /></button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {/* Generated library — accumulates across sources, reopenable */}
            {generated.length > 0 && (
              <div className="nb-lib">
                <div className="nb-feat-label">Generated <span className="nb-lib-count">{generated.length}</span></div>
                <div className="nb-lib-list">
                  {generated.map((g) => (
                    <button key={g.id} className="nb-lib-item" onClick={() => openSaved(g)} title={(g.sourceNames || []).join(", ") || "Reopen"}>
                      <span className="nb-lib-ic"><i className={"ti " + (FEATURES.find((f) => f.key === g.type)?.icon || "ti-file")} /></span>
                      <span className="nb-lib-meta">
                        <span className="nb-lib-title">{g.title}</span>
                        <span className="nb-lib-sub">{g.sourceNames?.length ? g.sourceNames.join(", ") : "all sources"}</span>
                      </span>
                      <span className="nb-lib-del" role="button" title="Remove" onClick={(e) => { e.stopPropagation(); removeGenerated(g.id); }}><i className="ti ti-x" /></span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CHAT */}
        <section className="nb-panel nb-chat">
          {selAsk && (
            <button
              className="nb-selask"
              style={{ left: selAsk.x, top: selAsk.y }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { send(`Explain this from my sources: "${selAsk.text}"`); setSelAsk(null); window.getSelection()?.removeAllRanges(); }}
            >
              <i className="ti ti-sparkles" /> Explain this
            </button>
          )}
          <div
            className="nb-chat-scroll"
            ref={chatScrollRef}
            onMouseUp={() => {
              const sel = window.getSelection();
              const text = sel && sel.toString().trim();
              if (!text || text.length < 8 || busy) { setSelAsk(null); return; }
              try {
                const rect = sel.getRangeAt(0).getBoundingClientRect();
                const host = chatScrollRef.current.getBoundingClientRect();
                setSelAsk({ text: text.slice(0, 400), x: Math.min(rect.left - host.left + rect.width / 2, host.width - 70), y: rect.top - host.top - 40 + chatScrollRef.current.scrollTop });
              } catch { setSelAsk(null); }
            }}
          >
            {!msgLoaded ? (
              <div className="nb-messages nb-chat-sk">
                <div className="nb-msg assistant"><div className="sk sk-ava" /><div className="nb-msg-body" style={{ width: "100%" }}><div className="sk sk-line w40" /><div className="sk sk-line" /><div className="sk sk-line" /><div className="sk sk-line w70" /></div></div>
                <div className="nb-msg assistant"><div className="sk sk-ava" /><div className="nb-msg-body" style={{ width: "100%" }}><div className="sk sk-line w40" /><div className="sk sk-line" /><div className="sk sk-line w70" /></div></div>
              </div>
            ) : messages.length === 0 ? (
              <div className="nb-welcome">
                <div className="nb-welcome-mark"><img src="/brand/welcome.png" alt="" aria-hidden="true" /></div>
                {briefing?.data ? (
                  <>
                    <div className="nb-brief-tag"><i className="ti ti-sparkles" /> Notebook briefing</div>
                    <h1>{briefing.data.headline || "Here's your briefing"}</h1>
                    {briefing.data.points?.length > 0 && (
                      <ul className="nb-brief-points">
                        {briefing.data.points.map((p, i) => <li key={i}><i className="ti ti-point-filled" />{p}</li>)}
                      </ul>
                    )}
                    <div className="nb-brief-ask">Ask about your sources</div>
                    <div className="nb-welcome-chips">
                      {(briefing.data.questions?.length ? briefing.data.questions : ["Summarize the key points", "What are the main takeaways?", "List the important dates & figures"]).map((s) => (
                        <button key={s} className="nb-welcome-chip" onClick={() => send(s)} disabled={busy}><i className="ti ti-arrow-up-right" />{s}</button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <h1>What do you want to know?</h1>
                    <p>{briefing?.loading ? "Reading your sources for a quick briefing…" : "Ask a question and the agent will retrieve, grade its sources and self-correct — with citations you can trust."}</p>
                    <div className="nb-welcome-chips">
                      {["Summarize the key points", "What are the main takeaways?", "List the important dates & figures", "Explain this like I'm new to it"].map((s) => (
                        <button key={s} className="nb-welcome-chip" onClick={() => send(s)} disabled={busy}><i className="ti ti-arrow-up-right" />{s}</button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="nb-messages">
                {messages.map((m) => m.role === "user" ? (
                  <div key={m.id} className="nb-msg user">
                    <div className="nb-user-bubble" dangerouslySetInnerHTML={{ __html: m.text }} />
                  </div>
                ) : (
                  <div key={m.id} className="nb-msg assistant">
                    <div className="nb-msg-avatar"><Logo /></div>
                    <div className="nb-msg-body">
                      <div className="nb-msg-rolerow">
                        <span className="nb-msg-role">Insightra</span>
                        {m.text && m.traceStatus === "done" && !m.artifactType && (() => {
                          const n = m.sources?.length || 0;
                          const lvl = n >= 2 ? "high" : n === 1 ? "medium" : "low";
                          const lbl = lvl === "high" ? "High grounding" : lvl === "medium" ? "Partial grounding" : "Low grounding";
                          return <span className={"nb-trust " + lvl} title={`${n} source${n === 1 ? "" : "s"} cited in this answer`}><span className="nb-trust-dot" />{lbl}</span>;
                        })()}
                      </div>

                      {/* Inline agent trace — live single-line "thinking", collapses when done */}
                      {m.role === "assistant" && m.trace?.length > 0 && (
                        m.traceStatus === "running" ? (
                          <div className="nb-think">
                            <span className="nb-think-spin"><i className="ti ti-loader-2 nb-spin" /></span>
                            <div className="nb-think-cur" key={m.trace[m.trace.length - 1].id}>
                              <span className="nb-think-label">{m.trace[m.trace.length - 1].label}</span>
                              <span className="nb-think-detail" dangerouslySetInnerHTML={{ __html: m.trace[m.trace.length - 1].detail || "" }} />
                            </div>
                          </div>
                        ) : (
                          <div className={"nb-msg-trace" + (m.traceOpen ? " open" : "")}>
                            <button className="nb-trace-toggle" onClick={() => toggleTrace(m.id)}>
                              <i className="ti ti-sparkles" />
                              <span>Reasoned through {m.trace.length} steps</span>
                              <i className={"ti ti-chevron-down nb-trace-caret" + (m.traceOpen ? " up" : "")} />
                            </button>
                            {m.traceOpen && (
                              <ul className="nb-think-list">
                                {m.trace.map((s) => (
                                  <li key={s.id} className="nb-think-item">
                                    <span className="nb-think-label">{s.label}</span>
                                    <span className="nb-think-detail" dangerouslySetInnerHTML={{ __html: s.detail || "" }} />
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )
                      )}

                      {/* Answer — inline analytical artifact, streamed text, or typing */}
                      {m.artifactLoading ? (
                        <div className="nb-msg-artifact loading"><span className="nb-think-spin"><i className="ti ti-loader-2 nb-spin" /></span> Analysing your sources…</div>
                      ) : m.artifact ? (
                        <div className="nb-msg-artifact"><Artifact data={m.artifact} /></div>
                      ) : m.text ? (
                        <div className="nb-msg-text" onClick={(e) => onCiteClick(e, m.sources)} dangerouslySetInnerHTML={{ __html: m.text }} />
                      ) : (m.trace?.length === 0 && <div className="nb-msg-text"><div className="nb-typing"><span /><span /><span /></div></div>)}

                      {m.sources?.length > 0 && (
                        <div className="nb-msg-sources">
                          <span className="nb-msg-sources-label">Sources</span>
                          {m.sources.map((s) => (
                            <button
                              key={s.n}
                              className={"nb-msg-source" + (s.snippet ? " clickable" : "")}
                              onClick={() => s.snippet && setCitePreview(s)}
                              title={s.snippet ? "View the cited passage" : undefined}
                            >
                              <span className="num">[{s.n}]</span> {s.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {m.role === "assistant" && m.text && m.traceStatus === "done" && !m.artifactType && (
                        <div className="nb-msg-actions">
                          <button className="nb-msg-act" onClick={() => copyAnswer(m.text)} title="Copy answer"><i className="ti ti-copy" /> Copy</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Composer */}
          <div className="nb-composer">
            <div className="nb-composer-inner">
              <textarea ref={inputRef} className="nb-composer-input" rows={1} placeholder="Ask anything about your sources…" value={input} onChange={(e) => { setInput(e.target.value); autoGrow(); }} onKeyDown={onKeyDown} />
              <button className="nb-composer-send" onClick={() => send()} disabled={!input.trim() || busy} title="Send (Enter)"><i className="ti ti-corner-down-left" /></button>
            </div>
            <div className="nb-composer-foot">
              <div className="nb-composer-foot-l">
                <div className="nb-tools">
                  <button className={"nb-tools-btn" + (toolsMenu ? " on" : "")} onClick={() => setToolsMenu((v) => !v)} title="Create from sources">
                    <i className="ti ti-wand" /> Create
                  </button>
                  {toolsMenu && (
                    <>
                      <div className="nb-cmodel-scrim" onClick={() => setToolsMenu(false)} />
                      <div className="nb-tools-menu" role="menu">
                        <div className="nb-tools-label">Create from your sources</div>
                        <div className="nb-tools-grid">
                          {FEATURES.map((f) => (
                            <button key={f.key} className={"nb-tools-item" + (isLocked(f.key) ? " locked" : "")} disabled={f.soon} title={isLocked(f.key) ? `${f.title} — Pro` : f.desc}
                              style={{ "--tint": f.tint, "--tink": f.ink }}
                              onClick={() => { setToolsMenu(false); launchFeature(f); }}>
                              <span className="nb-tools-ic"><i className={"ti " + f.icon} /></span>
                              <span>{f.title}</span>
                              {isLocked(f.key) && <i className="ti ti-lock nb-tools-lock" />}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="nb-tools">
                  <button className={"nb-tools-btn" + (explainMenu ? " on" : "")} onClick={() => setExplainMenu((v) => !v)} title="Explain in a fun style">
                    <i className="ti ti-sparkles" /> Explain
                  </button>
                  {explainMenu && (
                    <>
                      <div className="nb-cmodel-scrim" onClick={() => setExplainMenu(false)} />
                      <div className="nb-tools-menu nb-explain-menu" role="menu">
                        <div className="nb-tools-label">Explain as…</div>
                        <div className="nb-tools-explain">
                          {EXPLAIN_STYLES.map((e) => (
                            <button key={e.key} className="nb-explain-chip" onClick={() => { setExplainMenu(false); send(e.prompt); }} disabled={busy}>
                              <i className={"ti " + e.icon} /> {e.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <span className="nb-foot-hint"><i className="ti ti-shield-check" /> {selectedCount} source{selectedCount === 1 ? "" : "s"} · grounded</span>
              </div>
              <div className="nb-composer-foot-r">
                <div className={"nb-cmodel" + (modelMenu ? " open" : "")}>
                  <button type="button" className="nb-cmodel-btn" onClick={() => setModelMenu((v) => !v)} title="Model">
                    <span>{nbModel ? (MODELS.find((m) => m.id === nbModel)?.name || "Model") : "Default model"}</span>
                    <i className="ti ti-chevron-down nb-cmodel-caret" />
                  </button>
                  {modelMenu && (
                    <>
                      <div className="nb-cmodel-scrim" onClick={() => setModelMenu(false)} />
                      <div className="nb-cmodel-menu nb-cmodel-menu-r" role="menu">
                        <div className="nb-cmodel-menu-label">Models</div>
                        <button type="button" role="menuitemradio" aria-checked={!nbModel} className={"nb-cmodel-item is-default" + (!nbModel ? " on" : "")} onClick={() => { changeModel(""); setModelMenu(false); }}>
                          <span>Default model <em className="nb-cmodel-badge">default</em></span>
                          {!nbModel && <i className="ti ti-check" />}
                        </button>
                        {MODELS.map((m) => (
                          <button key={m.id} type="button" role="menuitemradio" aria-checked={nbModel === m.id} className={"nb-cmodel-item" + (nbModel === m.id ? " on" : "")} onClick={() => { changeModel(m.id); setModelMenu(false); }}>
                            <span>{m.name}</span>
                            {nbModel === m.id && <i className="ti ti-check" />}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
                <div className="nb-uwrap">
                  <button type="button" className={"nb-foot-ring" + (busy ? " busy" : "") + (usageOpen ? " active" : "")} onClick={() => { setUsageOpen((v) => !v); refreshUsage(); }} title="Usage">
                    <span className="nb-foot-ring-dot" />
                  </button>
                  {usageOpen && (
                    <>
                      <div className="nb-cmodel-scrim" onClick={() => setUsageOpen(false)} />
                      <div className="nb-usage-pop" role="dialog" aria-label="Usage">
                        <div className="nb-usage-pop-head">
                          <span>Usage · this notebook</span>
                          <span className="nb-usage-live"><i className="ti ti-circle-filled" /> live</span>
                        </div>
                        {usage && usage.queries > 0 ? (
                          <>
                            <div className="nb-usage-stats">
                              <div className="nb-ustat"><b>{usage.queries}</b><span>queries</span></div>
                              <div className="nb-ustat"><b>{usage.tokens >= 1000 ? (usage.tokens / 1000).toFixed(1) + "k" : usage.tokens}</b><span>tokens</span></div>
                              <div className="nb-ustat"><b>${usage.estCost.toFixed(2)}</b><span>est. cost</span></div>
                            </div>
                            {usage.byModel?.length > 0 && (
                              <div className="nb-usage-models">
                                <div className="nb-usage-mlabel">By model</div>
                                {usage.byModel.map((m) => {
                                  const pct = usage.tokens ? Math.max(4, Math.round((m.tokens / usage.tokens) * 100)) : 0;
                                  return (
                                    <div className="nb-usage-mrow" key={m.model}>
                                      <div className="nb-usage-mtop">
                                        <span className="nb-usage-mname">{MODELS.find((x) => x.id === m.model)?.name || m.model}</span>
                                        <span className="nb-usage-mval">{m.tokens >= 1000 ? (m.tokens / 1000).toFixed(1) + "k" : m.tokens} · ${m.cost.toFixed(2)}</span>
                                      </div>
                                      <div className="nb-usage-bar"><i style={{ width: pct + "%" }} /></div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="nb-usage-empty">No usage yet. Ask a question and it’ll show up here.</div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STUDIO */}
        <aside className={"nb-panel nb-studio" + (studioOpen ? " open" : "")}>
          <div className="nb-panel-head">
            <div className="nb-panel-title"><i className="ti ti-wand" /><span>Studio</span></div>
            <button className="nb-panel-collapse nb-desktop-only" onClick={() => setStudioHidden(true)} title="Hide studio"><i className="ti ti-layout-sidebar-right-collapse" /></button>
            <button className="btn btn-icon btn-xs nb-icon-btn nb-mobile-only" onClick={() => setStudioOpen(false)}><i className="ti ti-x" /></button>
          </div>
          <div className="nb-panel-body">
            <p className="nb-studio-lead">Turn your sources into something new.</p>
            <div className="nb-studio-grid">
              {FEATURES.map((f) => (
                <button key={f.key} className={"nb-studio-card" + (f.soon ? " soon" : "") + (f.star ? " star" : "")} onClick={() => openArtifact(f)} disabled={f.soon}>
                  {f.star && <span className="nb-star-tag"><i className="ti ti-star-filled" /></span>}
                  <span className="nb-studio-icon"><i className={"ti " + f.icon} /></span>
                  <span className="nb-studio-title">{f.title}{f.soon && <span className="nb-soon-text">soon</span>}</span>
                  <span className="nb-studio-desc">{f.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {/* Backdrop for mobile panels */}
      <div className={"nb-backdrop" + (sourcesOpen || studioOpen ? " show" : "")} onClick={() => { setSourcesOpen(false); setStudioOpen(false); }} />

      {/* First-run onboarding modal — upload or scrape a source before chatting */}
      {onboard && (
        <div className="nb-modal-overlay" onClick={() => setOnboard(false)}>
          <div className="ob" onClick={(e) => e.stopPropagation()}>
            <button className="ob-close" onClick={() => setOnboard(false)} title="Close"><i className="ti ti-x" /></button>
            <div className="ob-head">
              <span className="ob-mark"><i className="ti ti-cloud-upload" /></span>
              <h2>Add a source</h2>
              <p>Upload a document or paste a website / YouTube URL — the agent reads it, then you can chat with citations.</p>
            </div>

            <div className="ob-tabs">
              <button className={"ob-tab" + (onboardTab === "upload" ? " on" : "")} onClick={() => setOnboardTab("upload")}><i className="ti ti-file-upload" /> Upload files</button>
              <button className={"ob-tab" + (onboardTab === "url" ? " on" : "")} onClick={() => setOnboardTab("url")}><i className="ti ti-world" /> Website URL</button>
            </div>

            <div className="ob-body">
              {onboardTab === "upload" ? (
                <label
                  className={"ob-drop" + (dragging ? " dragover" : "")}
                  onDragEnter={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={(e) => { e.preventDefault(); setDragging(false); }}
                  onDrop={onDrop}
                >
                  <input type="file" accept=".pdf,.docx,.txt,.csv,.md" multiple hidden onChange={(e) => { addFiles([...e.target.files]); e.target.value = ""; }} />
                  <span className="ob-drop-ic"><i className="ti ti-cloud-upload" /></span>
                  <span className="ob-drop-title">Drag &amp; drop, or <em>browse</em></span>
                  <span className="ob-drop-hint">PDF · DOCX · TXT · CSV · Markdown</span>
                </label>
              ) : (
                <div className="ob-url">
                  <div className="ob-url-row">
                    <span className="ob-url-ic"><i className="ti ti-link" /></span>
                    <input
                      className="ob-url-input"
                      placeholder="Paste a website or YouTube URL…"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addUrl(urlInput); } }}
                    />
                    <button className="ob-url-btn" onClick={() => addUrl(urlInput)} disabled={!urlInput.trim() || urlBusy}>
                      {urlBusy ? <><i className="ti ti-loader-2 nb-spin" /> Scraping…</> : <><i className="ti ti-download" /> Scrape</>}
                    </button>
                  </div>
                  {urlErr && <div className="ob-url-err"><i className="ti ti-alert-circle" /> {urlErr}</div>}
                  <p className="ob-url-note">Paste a web page (we extract the text) or a YouTube link (we pull the transcript).</p>
                </div>
              )}

              {sources.length > 0 && (
                <ul className="ob-list">
                  {sources.map((s) => (
                    <li key={s.id} className="ob-item">
                      <span className={"nb-source-icon " + AgentAPI.typeClass(s.type)}><i className={"ti " + AgentAPI.ICONS[AgentAPI.typeClass(s.type)]} /></span>
                      <span className="ob-item-name" title={s.name}>{s.name}</span>
                      {s.status === "processing"
                        ? <span className="ob-item-status"><i className="ti ti-loader-2 nb-spin" /> reading…</span>
                        : <span className="ob-item-status ready"><i className="ti ti-circle-check-filled" /> {s.chunks} chunks</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="ob-foot">
              <button className="ob-skip" onClick={() => setOnboard(false)}>Skip for now</button>
              <button className="ob-go" onClick={() => setOnboard(false)}>
                {readyCount > 0 ? <>Start chatting <i className="ti ti-arrow-right" /></> : <>I&apos;ll add later</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share modal */}
      {share?.open && (
        <div className="nb-modal-overlay" onClick={() => setShare(null)}>
          <div className="nb-share" onClick={(e) => e.stopPropagation()}>
            <button className="ob-close" onClick={() => setShare(null)}><i className="ti ti-x" /></button>
            <div className="nb-share-head">
              <span className="ob-mark"><i className="ti ti-share" /></span>
              <h2>Share this notebook</h2>
              <p>Anyone with the link can view the conversation and sources — read-only, no sign-in needed.</p>
            </div>
            {share.busy ? (
              <div className="nb-share-loading"><i className="ti ti-loader-2 nb-spin" /> Creating link…</div>
            ) : share.error ? (
              <div className="ob-url-err"><i className="ti ti-alert-circle" /> {share.error}</div>
            ) : (
              <>
                <div className="nb-share-row">
                  <input className="nb-share-input" readOnly value={shareUrl} onFocus={(e) => e.target.select()} />
                  <button className="nb-share-copy" onClick={copyLink}>{share.copied ? <><i className="ti ti-check" /> Copied</> : <><i className="ti ti-copy" /> Copy</>}</button>
                </div>
                <div className="nb-share-foot">
                  <a href={shareUrl} target="_blank" rel="noreferrer" className="nb-share-open"><i className="ti ti-external-link" /> Open link</a>
                  <button className="nb-share-stop" onClick={stopShare}>Stop sharing</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Citation → source passage drawer */}
      {citePreview && (
        <>
          <div className="nb-cite-scrim" onClick={() => setCitePreview(null)} />
          <aside className="nb-cite-drawer">
            <div className="nb-cite-drawer-head">
              <div className="nb-panel-title"><i className="ti ti-quote" /><span>Cited source</span></div>
              <button className="btn btn-icon btn-sm nb-icon-btn" onClick={() => setCitePreview(null)}><i className="ti ti-x" /></button>
            </div>
            <div className="nb-cite-drawer-body">
              <div className="nb-cite-src">
                <span className="nb-cite-badge">[{citePreview.n}]</span>
                <span className="nb-cite-label" title={citePreview.label}>{citePreview.label}</span>
              </div>
              <div className="nb-cite-passage">{citePreview.snippet}</div>
              <p className="nb-cite-note"><i className="ti ti-info-circle" /> The exact passage the agent used to ground this citation.</p>
            </div>
          </aside>
        </>
      )}

      {/* Artifact modal */}
      {artifact?.open && (
        <div className="nb-modal-overlay" onClick={closeArtifact}>
          <div className={"nb-modal" + (WIDE_ARTIFACTS.includes(artifact.type) ? " wide" : "")} onClick={(e) => e.stopPropagation()}>
            <div className="nb-modal-head">
              <div className="nb-panel-title"><i className={"ti " + (FEATURES.find((f) => f.key === artifact.type)?.icon || "ti-wand")} /><span>{FEATURE_TITLE[artifact.type]}</span></div>
              <div className="d-flex align-items-center gap-2">
                {!artifact.loading && !artifact.error && artifact.data && (
                  <button className="btn btn-icon btn-sm nb-icon-btn" onClick={downloadArtifact} title="Download as PNG"><i className="ti ti-download" /></button>
                )}
                <button className="btn btn-icon btn-sm nb-icon-btn" onClick={closeArtifact}><i className="ti ti-x" /></button>
              </div>
            </div>
            <div className="nb-modal-body">
              {artifact.loading ? (
                <div className="nb-artifact-loading">
                  <div className="nb-typing"><span /><span /><span /></div>
                  <p>Generating {FEATURE_TITLE[artifact.type]?.toLowerCase()} from your sources…</p>
                </div>
              ) : artifact.error ? (
                <div className="nb-artifact-loading"><i className="ti ti-alert-circle" style={{ fontSize: 30, color: "var(--danger)" }} /><p>{artifact.error}</p></div>
              ) : (
                <div ref={artifactRef}><Artifact data={artifact.data} /></div>
              )}
            </div>
          </div>
        </div>
      )}

      <UpgradeModal open={upgradeOpen} initial="pro" onClose={() => setUpgradeOpen(false)} onDone={(p) => { setPlan(p); setUpgradeOpen(false); toast(`You're on ${p.charAt(0).toUpperCase() + p.slice(1)} — everything unlocked 🎉`, "success"); }} />
      <Toaster />
    </div>
  );
}

/* ---------------- artifact renderer ---------------- */
function Artifact({ data }) {
  if (!data) return null;
  switch (data.kind) {
    case "mindmap":
      return <MindMap data={data} />;
    case "flashcards":
      return <Flashcards data={data} />;
    case "quiz":
      return <QuizTable data={data} />;
    case "report":
      return <Report data={data} />;
    case "insights":
      return <Insights data={data} />;
    case "infographic":
      return <Infographic data={data} />;
    case "audio":
      return <AudioOverview data={data} />;
    case "compare":
      return <Comparison data={data} />;
    case "contradiction":
      return <Contradictions data={data} />;
    case "debate":
      return <Debate data={data} />;
    case "knowledgegraph":
      return <KnowledgeGraph data={data} />;
    case "interview":
      return <Interview data={data} />;
    case "comic":
      return <Comic data={data} />;
    case "text":
      return <div className="nb-artifact-text">{data.body.map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: p }} />)}</div>;
    case "list":
      return (
        <ul className="nb-artifact-list">
          {data.items.map((it, i) => <li key={i}><span className="nb-artifact-list-icon"><i className={"ti " + it.icon} /></span><span>{it.text}</span></li>)}
        </ul>
      );
    case "faq":
      return (
        <div className="nb-artifact-faq">
          {data.items.map((it, i) => <div key={i} className="nb-faq-item"><div className="nb-faq-q"><i className="ti ti-help-circle" />{it.q}</div><div className="nb-faq-a">{it.a}</div></div>)}
        </div>
      );
    case "timeline":
      return (
        <ol className="nb-artifact-timeline">
          {data.items.map((it, i) => <li key={i} className={"tone-" + it.tone}><span className="nb-tl-date">{it.date}</span><span className="nb-tl-title">{it.title}</span></li>)}
        </ol>
      );
    case "kpis":
      return (
        <div className="nb-artifact-kpis">
          {data.items.map((it, i) => (
            <div key={i} className="nb-kpi">
              <div className="nb-kpi-label">{it.label}</div>
              <div className="nb-kpi-value">{it.value}</div>
              <div className={"nb-kpi-delta tone-" + it.tone}>{it.delta}</div>
            </div>
          ))}
        </div>
      );
    default:
      return <div className="nb-artifact-text"><p>Nothing to show.</p></div>;
  }
}
