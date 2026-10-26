/* Chunking + prompt helpers for retrieval-augmented generation. */

export function chunkText(text, target = 1100, overlap = 150) {
  const clean = text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];
  const paras = clean.split(/\n\n+/);
  const chunks = [];
  let buf = "";
  for (const p of paras) {
    if ((buf + "\n\n" + p).length > target && buf) {
      chunks.push(buf.trim());
      buf = buf.slice(Math.max(0, buf.length - overlap)) + "\n\n" + p;
    } else {
      buf = buf ? buf + "\n\n" + p : p;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  // hard-split any oversized chunk
  const out = [];
  for (const c of chunks) {
    if (c.length <= target * 1.6) { out.push(c); continue; }
    for (let i = 0; i < c.length; i += target) out.push(c.slice(i, i + target));
  }
  return out;
}

export function buildPrompt(query, contexts) {
  const sources = contexts
    .map((c, i) => `[${i + 1}] (${c.label})\n${c.content}`)
    .join("\n\n---\n\n");
  return `Answer the question using ONLY the sources below. Cite the sources you use inline with their bracket numbers like [1] or [2]. If the answer is not contained in the sources, say you couldn't find it in the provided documents — do not invent facts.

SOURCES:
${sources}

QUESTION: ${query}

ANSWER:`;
}

export const SYSTEM_PROMPT =
  "You are a precise research assistant that answers strictly from the user's provided documents. Every factual claim must be grounded in the given sources and cited with bracket numbers. Be concise and never fabricate.";
