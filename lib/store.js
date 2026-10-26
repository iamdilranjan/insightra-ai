/* ============================================================
   Notebook store — now backed by Supabase Postgres via /api/notebooks.
   All functions are async and return normalised camelCase records.
   ============================================================ */

export { TEMPLATES } from "@/lib/templates";

function normalize(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    template: row.template,
    cover: row.cover,
    sourceCount: row.source_count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listNotebooks() {
  const res = await fetch("/api/notebooks", { cache: "no-store" });
  if (!res.ok) return [];
  const rows = await res.json();
  return Array.isArray(rows) ? rows.map(normalize) : [];
}

export async function getNotebook(id) {
  const res = await fetch(`/api/notebooks/${id}`, { cache: "no-store" });
  if (!res.ok) return null;
  return normalize(await res.json());
}

export async function createNotebook({ template } = {}) {
  const res = await fetch("/api/notebooks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ template }),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.message || "Could not create notebook");
  }
  return normalize(await res.json());
}

export async function updateNotebook(id, patch) {
  const body = {};
  if (typeof patch.title === "string") body.title = patch.title;
  if (Number.isInteger(patch.sourceCount)) body.source_count = patch.sourceCount;
  if (!Object.keys(body).length) return null;
  const res = await fetch(`/api/notebooks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return null;
  return normalize(await res.json());
}

export async function deleteNotebook(id) {
  await fetch(`/api/notebooks/${id}`, { method: "DELETE" });
}

export function relativeTime(ts) {
  const t = typeof ts === "number" ? ts : new Date(ts).getTime();
  const s = Math.floor((Date.now() - t) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(t).toLocaleDateString();
}
