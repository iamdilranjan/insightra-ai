/* ============================================================
   Embeddings for semantic (vector) retrieval. Both providers
   are normalised to 768 dims to match the chunks.embedding
   column. Prefers Google (free) then OpenAI. Returns null when
   no embedding key is configured → caller falls back to FTS.
   ============================================================ */

export function embedProvider(cfg) {
  if (cfg?.google_key) return "google";
  if (cfg?.openai_key) return "openai";
  return null;
}

export async function embedTexts(texts, cfg) {
  const p = embedProvider(cfg);
  if (!p || !texts.length) return null;
  try {
    return p === "google" ? await embedGemini(texts, cfg.google_key) : await embedOpenAI(texts, cfg.openai_key);
  } catch (e) {
    console.error("embed error:", e.message);
    return null;
  }
}

export const toVectorLiteral = (arr) => "[" + arr.join(",") + "]";

async function embedGemini(texts, key) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:batchEmbedContents?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      requests: texts.map((t) => ({
        model: "models/text-embedding-004",
        content: { parts: [{ text: t }] },
        outputDimensionality: 768,
      })),
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Gemini embed ${res.status}`);
  return (data.embeddings || []).map((e) => e.values);
}

async function embedOpenAI(texts, key) {
  const res = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ model: "text-embedding-3-small", input: texts, dimensions: 768 }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `OpenAI embed ${res.status}`);
  return (data.data || []).sort((a, b) => a.index - b.index).map((d) => d.embedding);
}
