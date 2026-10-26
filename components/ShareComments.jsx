"use client";
import { useEffect, useState } from "react";

export default function ShareComments({ token }) {
  const [items, setItems] = useState([]);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    fetch(`/api/share/${token}/comments`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setItems(Array.isArray(d) ? d : []))
      .catch(() => {});

  useEffect(() => { load(); }, [token]);

  const submit = async (e) => {
    e.preventDefault();
    if (!body.trim() || busy) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/share/${token}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ author, body }) });
      if (r.ok) { setBody(""); load(); }
    } finally { setBusy(false); }
  };

  return (
    <div className="sh-comments">
      <h3><i className="ti ti-messages" /> Comments{items.length ? ` (${items.length})` : ""}</h3>
      <ul className="sh-clist">
        {items.map((c) => (
          <li key={c.id} className="sh-citem">
            <div className="sh-cavatar">{(c.author || "A")[0].toUpperCase()}</div>
            <div className="sh-cmain">
              <div className="sh-cname-r">{c.author || "Anonymous"}</div>
              <div className="sh-cbody">{c.body}</div>
            </div>
          </li>
        ))}
        {!items.length && <li className="sh-cempty">No comments yet — be the first.</li>}
      </ul>
      <form className="sh-cform" onSubmit={submit}>
        <input className="sh-cname-in" placeholder="Your name (optional)" value={author} maxLength={60} onChange={(e) => setAuthor(e.target.value)} />
        <div className="sh-crow">
          <textarea className="sh-cinput" placeholder="Add a comment…" rows={2} value={body} maxLength={2000} onChange={(e) => setBody(e.target.value)} />
          <button className="sh-cbtn" disabled={!body.trim() || busy}>{busy ? <i className="ti ti-loader-2 nb-spin" /> : "Post"}</button>
        </div>
      </form>
    </div>
  );
}
