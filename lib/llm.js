/* ============================================================
   LLM provider router. Given a model id + the user's stored
   keys, calls the right provider and returns plain text.
   - Anthropic (claude-*): Messages API. NO temperature/top_p
     (Opus 4.8 / Sonnet 5 reject them with a 400).
   - Groq (llama-*): OpenAI-compatible chat completions.
   - Google (gemini-*): Gemini generateContent.
   ============================================================ */

import { decryptSecret } from "@/lib/crypto";

export function providerFor(model) {
  if (!model) return "anthropic";
  if (model.startsWith("claude")) return "anthropic";
  if (model.startsWith("llama") || model.startsWith("mixtral") || model.startsWith("gemma")) return "groq";
  if (model.startsWith("gemini")) return "google";
  return "anthropic";
}

export const PROVIDER_LABEL = { anthropic: "Anthropic", groq: "Groq", google: "Google (Gemini)", openai: "OpenAI" };
export const KEY_COLUMN = { anthropic: "anthropic_key", groq: "groq_key", google: "google_key", openai: "openai_key", tavily: "tavily_key" };
export const KEY_ENV = { anthropic: "ANTHROPIC_API_KEY", groq: "GROQ_API_KEY", google: "GOOGLE_API_KEY", openai: "OPENAI_API_KEY", tavily: "TAVILY_API_KEY" };

// user's own key wins; otherwise fall back to the owner's server env key
export function resolveKey(cfg, provider) {
  const fromUser = decryptSecret(cfg?.[KEY_COLUMN[provider]]);
  const fromEnv = process.env[KEY_ENV[provider]];
  return (fromUser || fromEnv || "").trim();
}

export async function callLLM({ model, apiKey, system, prompt, maxTokens = 1024, temperature = 0.2 }) {
  const provider = providerFor(model);
  if (provider === "anthropic") return callAnthropic({ model, apiKey, system, prompt, maxTokens });
  if (provider === "groq") return callGroq({ model, apiKey, system, prompt, maxTokens, temperature });
  return callGemini({ model, apiKey, system, prompt, maxTokens, temperature });
}

async function callAnthropic({ model, apiKey, system, prompt, maxTokens }) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    // NOTE: no temperature/top_p — Opus 4.8 / Sonnet 5 reject them.
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Anthropic error ${res.status}`);
  return (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("").trim();
}

async function callGroq({ model, apiKey, system, prompt, maxTokens, temperature }) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature,
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Groq error ${res.status}`);
  return (data.choices?.[0]?.message?.content || "").trim();
}

async function callGemini({ model, apiKey, system, prompt, maxTokens, temperature }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: maxTokens, temperature },
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Gemini error ${res.status}`);
  return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
}
