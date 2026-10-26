"use client";
import { useEffect, useState } from "react";

let counter = 0;
export function toast(message, type = "info") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("nb-toast", { detail: { id: ++counter, message, type } }));
}

export default function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const onToast = (e) => {
      const t = e.detail;
      setItems((prev) => [...prev, t]);
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== t.id)), 4200);
    };
    window.addEventListener("nb-toast", onToast);
    return () => window.removeEventListener("nb-toast", onToast);
  }, []);

  return (
    <div className="nb-toaster" aria-live="polite" aria-atomic="false">
      {items.map((t) => (
        <div key={t.id} className={"nb-toast " + t.type} role="status">
          <i className={"ti " + (t.type === "error" ? "ti-alert-circle" : t.type === "success" ? "ti-circle-check" : "ti-info-circle")} aria-hidden="true" />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
