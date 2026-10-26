"use client";
import { useEffect, useRef, useState } from "react";

/* Audio Overview — a two-host podcast (Maya & Ethan) read aloud with the
   browser's free Web Speech API. Play / pause / jump, live transcript
   highlight and a speaking equalizer. */

const HOSTS = {
  A: { name: "Maya", who: "Host", cls: "a" },
  B: { name: "Ethan", who: "Analyst", cls: "b" },
};

export default function AudioOverview({ data }) {
  const segments = Array.isArray(data?.segments) ? data.segments : [];
  const [status, setStatus] = useState("idle"); // idle | playing | paused
  const [idx, setIdx] = useState(-1);
  const [supported, setSupported] = useState(true);
  const voices = useRef({ a: null, b: null });
  const cur = useRef(0);
  const stopped = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) { setSupported(false); return; }
    const pick = () => {
      const all = window.speechSynthesis.getVoices();
      if (!all.length) return;
      const en = all.filter((v) => /^en\b|en[-_]/i.test(v.lang));
      const pool = en.length ? en : all;
      const a = pool.find((v) => /female|samantha|zira|jenny|aria|susan|eva|sonia/i.test(v.name)) || pool[0];
      const b = pool.find((v) => v !== a && /male|david|mark|guy|george|daniel|alex|ryan/i.test(v.name)) || pool[1] || pool[0];
      voices.current = { a, b };
    };
    pick();
    window.speechSynthesis.onvoiceschanged = pick;
    return () => { stopped.current = true; try { window.speechSynthesis.cancel(); } catch {} };
  }, []);

  const playFrom = (start) => {
    if (!window.speechSynthesis) return;
    stopped.current = false;
    const synth = window.speechSynthesis;
    synth.cancel();
    setStatus("playing");
    let i = start;
    const next = () => {
      if (stopped.current || i >= segments.length) { setStatus("idle"); setIdx(-1); cur.current = 0; return; }
      const seg = segments[i];
      setIdx(i); cur.current = i;
      const u = new SpeechSynthesisUtterance(seg.text);
      const isB = seg.speaker === "B";
      const v = isB ? voices.current.b : voices.current.a;
      if (v) u.voice = v;
      u.rate = isB ? 1.0 : 1.06;      // Ethan measured, Maya a touch livelier
      u.pitch = isB ? 0.88 : 1.14;
      u.onend = () => { i += 1; setTimeout(next, 180); };
      u.onerror = () => { i += 1; setTimeout(next, 60); };
      synth.speak(u);
    };
    next();
  };

  const pause = () => { stopped.current = true; try { window.speechSynthesis.cancel(); } catch {} setStatus("paused"); };
  const toggle = () => {
    if (status === "playing") pause();
    else if (status === "paused") playFrom(cur.current);
    else playFrom(0);
  };

  if (!segments.length) return <div className="nb-artifact-text"><p>No dialogue was generated.</p></div>;

  const pct = idx >= 0 ? Math.round(((idx + 1) / segments.length) * 100) : (status === "paused" ? Math.round((cur.current / segments.length) * 100) : 0);

  return (
    <div className="nb-audio">
      {/* player bar */}
      <div className="nb-audio-player">
        <button className="nb-audio-play" onClick={toggle} title={status === "playing" ? "Pause" : "Play"}>
          <i className={"ti " + (status === "playing" ? "ti-player-pause-filled" : "ti-player-play-filled")} />
        </button>
        <div className="nb-audio-meta">
          <div className="nb-audio-title">{data.title || "Audio Overview"}</div>
          <div className="nb-audio-hosts">
            <span className="nb-audio-host a"><span className="nb-audio-av">M</span> Maya</span>
            <span className="nb-audio-host b"><span className="nb-audio-av">E</span> Ethan</span>
            <span className="nb-audio-dur">· {segments.length} turns</span>
          </div>
          <div className="nb-audio-bar"><span style={{ width: pct + "%" }} /></div>
        </div>
        {status === "playing" && <div className="nb-audio-eq"><span /><span /><span /><span /></div>}
      </div>

      {!supported && <div className="nb-audio-note">Audio playback isn’t supported in this browser — read the transcript below.</div>}

      {/* transcript */}
      <div className="nb-audio-script">
        {segments.map((s, i) => {
          const h = HOSTS[s.speaker] || HOSTS.A;
          return (
            <button
              key={i}
              className={"nb-audio-line " + h.cls + (i === idx ? " on" : "")}
              onClick={() => (supported ? playFrom(i) : null)}
              title={supported ? "Play from here" : undefined}
            >
              <span className="nb-audio-line-av">{h.name[0]}</span>
              <span className="nb-audio-line-body">
                <span className="nb-audio-line-name">{h.name}{i === idx && status === "playing" && <span className="nb-audio-eq sm"><span /><span /><span /></span>}</span>
                <span className="nb-audio-line-text">{s.text}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
