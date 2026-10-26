import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { chunkText } from "@/lib/rag";
import { embedTexts, toVectorLiteral } from "@/lib/embed";
import { resolveKey } from "@/lib/llm";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60; // Vercel: LLM + embedding calls can outlast the 10s default

async function ownsNotebook(uid, nbId) {
  const { rows } = await query("select id from notebooks where id = $1 and user_id = $2", [nbId, uid]);
  return rows.length > 0;
}

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&rsquo;|&lsquo;/g, "'").replace(/&mdash;/g, "—")
    .replace(/&#(\d+);/g, (_, n) => { try { return String.fromCharCode(+n); } catch { return " "; } });
}

// crude but dependency-free HTML → readable text + <title>
function htmlToText(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]).replace(/\s+/g, " ").trim() : "";
  let body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|head|nav|footer|form)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|section|article|h[1-6]|li|tr|blockquote|pre)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  body = decodeEntities(body).replace(/[ \t\f\v]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return { title, text: body };
}

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

function isYouTube(url, host) {
  return /(?:^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i.test(host || "") || /youtu\.?be/i.test(url);
}

// fetch a YouTube video's caption transcript (no API key needed)
async function fetchYouTubeTranscript(url) {
  const m = url.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  if (!m) return null;
  const id = m[1];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 16000);
  const headers = { "user-agent": UA, "accept-language": "en-US,en;q=0.9", cookie: "CONSENT=YES+cb.20210328-17-p0.en+FX+" };
  try {
    const page = await (await fetch(`https://www.youtube.com/watch?v=${id}&hl=en&bpctr=9999999999&has_verified=1`, { signal: ctrl.signal, headers })).text();
    const tm = page.match(/<title>([^<]*)<\/title>/i);
    const title = tm ? decodeEntities(tm[1]).replace(/\s*-\s*YouTube\s*$/i, "").trim() : "YouTube video";

    // caption tracks via the ANDROID innertube client — its caption URLs are
    // fetchable server-side without a proof-of-origin token (WEB's are not).
    let tracks = null;
    const ANDROID_KEY = "AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w";
    const ANDROID_UA = "com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip";
    try {
      const pj = await (await fetch(`https://www.youtube.com/youtubei/v1/player?key=${ANDROID_KEY}`, {
        method: "POST",
        signal: ctrl.signal,
        headers: { "content-type": "application/json", "user-agent": ANDROID_UA },
        body: JSON.stringify({ context: { client: { clientName: "ANDROID", clientVersion: "19.09.37", androidSdkVersion: 30, hl: "en", gl: "US" } }, videoId: id }),
      })).json();
      tracks = pj?.captions?.playerCaptionsTracklistRenderer?.captionTracks || null;
    } catch {}
    if (!tracks) {
      const cm = page.match(/"captionTracks":(\[.*?\])\s*,\s*"audioTracks"/s) || page.match(/"captionTracks":(\[.*?\])/s);
      if (cm) { try { tracks = JSON.parse(cm[1]); } catch {} }
    }
    headers["user-agent"] = ANDROID_UA;
    if (!Array.isArray(tracks) || !tracks.length) return { title, text: "" };

    const track = tracks.find((t) => (t.languageCode || "").toLowerCase().startsWith("en")) || tracks[0];
    if (!track?.baseUrl) return { title, text: "" };
    const base = track.baseUrl.replace(/\\u0026/g, "&");

    // prefer json3 (structured), fall back to the default XML
    let text = "";
    try {
      const j = await (await fetch(base + "&fmt=json3", { signal: ctrl.signal, headers })).json();
      text = (j.events || []).flatMap((e) => (e.segs || []).map((sg) => sg.utf8 || "")).join("").replace(/\s+/g, " ").trim();
    } catch {}
    if (text.length < 40) {
      const xml = await (await fetch(base, { signal: ctrl.signal, headers })).text();
      text = [...xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)]
        .map((x) => decodeEntities(decodeEntities(x[1].replace(/<[^>]+>/g, ""))).replace(/\s+/g, " ").trim())
        .filter(Boolean).join(" ");
    }
    return { title, text };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const SKIP_URL = /\.(pdf|jpe?g|png|gif|svg|webp|zip|mp[34]|css|js|ico|woff2?|ttf|xml|rss|json)(\?|$)/i;
const SKIP_PATH = /\/(login|sign-?in|sign-?up|register|cart|checkout|account|logout|privacy|terms|wp-admin|tag\/|category\/|\?replytocom)/i;

// crawl a site: seed page + same-origin internal links, up to a small cap
async function crawlSite(seedUrl, host) {
  const headers = { "user-agent": UA, accept: "text/html,application/xhtml+xml", "accept-language": "en-US,en;q=0.9" };
  const origin = new URL(seedUrl).origin;
  const seen = new Set();
  const queue = [seedUrl];
  const pages = [];
  const MAX_PAGES = 8;
  const deadline = Date.now() + 28000;
  let seedTitle = "";

  while (queue.length && pages.length < MAX_PAGES && Date.now() < deadline) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    let html = "";
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 9000);
      const res = await fetch(url, { signal: ctrl.signal, redirect: "follow", headers });
      clearTimeout(t);
      if (!res.ok) continue;
      if (!(res.headers.get("content-type") || "").includes("html")) continue;
      html = await res.text();
    } catch { continue; }

    const { title, text } = htmlToText(html);
    if (!seedTitle) seedTitle = title;
    if (text && text.length > 120) pages.push({ url, title, text });

    // discover more same-origin links
    if (pages.length + queue.length < MAX_PAGES + 6) {
      for (const m of html.matchAll(/href=["']([^"']+)["']/g)) {
        let abs;
        try { abs = new URL(m[1], url).href.split("#")[0]; } catch { continue; }
        if (!abs.startsWith(origin) || SKIP_URL.test(abs) || SKIP_PATH.test(abs)) continue;
        if (!seen.has(abs) && !queue.includes(abs)) queue.push(abs);
      }
    }
  }

  if (!pages.length) return { title: seedTitle || host, text: "", pages: 0 };
  const text = pages.map((p) => `# ${(p.title || p.url).slice(0, 120)}\n${p.text}`).join("\n\n");
  return { title: seedTitle || host, text, pages: pages.length };
}

export async function POST(req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await ownsNotebook(s.uid, params.id))) return NextResponse.json({ error: "not found" }, { status: 404 });

  try {
    const body = await req.json().catch(() => ({}));
    let url = (body.url || "").trim();
    if (!url) return NextResponse.json({ error: "URL required" }, { status: 400 });
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    let host;
    try { host = new URL(url).hostname.replace(/^www\./, ""); }
    catch { return NextResponse.json({ error: "That doesn't look like a valid URL." }, { status: 400 }); }

    // ---- YouTube video → transcript, otherwise HTML page → readable text ----
    let title, text, docType;
    if (isYouTube(url, host)) {
      const yt = await fetchYouTubeTranscript(url);
      if (!yt) return NextResponse.json({ error: "Couldn't reach that video." }, { status: 422 });
      if (!yt.text || yt.text.length < 40) return NextResponse.json({ error: "Couldn't fetch this video's transcript — YouTube may be blocking it, or captions are disabled. Try a different video or paste the transcript as text." }, { status: 422 });
      title = yt.title; text = yt.text; docType = "video";
    } else {
      // crawl the site (seed page + internal same-origin pages)
      let site;
      try {
        site = await crawlSite(url, host);
      } catch (e) {
        return NextResponse.json({ error: `Couldn't reach the site: ${e.message}` }, { status: 422 });
      }
      if (!site.text) return NextResponse.json({ error: "Couldn't read any readable text from that site." }, { status: 422 });
      title = site.pages > 1 ? `${site.title} (${site.pages} pages)` : site.title;
      text = site.text; docType = "url";
    }

    const parts = chunkText(text);
    if (!parts.length) return NextResponse.json({ error: "No readable text found." }, { status: 422 });

    const name = (title || host).slice(0, 160);
    const size = text.length;

    const { rows: docRows } = await query(
      "insert into documents (notebook_id, user_id, name, type, size, chunk_count) values ($1,$2,$3,$4,$5,$6) returning id",
      [params.id, s.uid, name, docType, size, parts.length]
    );
    const docId = docRows[0].id;

    // semantic embeddings (optional; null → FTS-only)
    await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [s.uid]);
    const { rows: setRows } = await query("select google_key, openai_key from user_settings where user_id = $1", [s.uid]);
    const cfg = setRows[0] || {};
    const embedCfg = { google_key: resolveKey(cfg, "google"), openai_key: resolveKey(cfg, "openai") };
    const vectors = await embedTexts(parts, embedCfg);

    const rowsSql = [];
    const args = [];
    parts.forEach((content, i) => {
      const b = i * 5;
      rowsSql.push(`($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, to_tsvector('english', $${b + 4}), $${b + 5}::vector)`);
      args.push(docId, params.id, i, content, vectors && vectors[i] ? toVectorLiteral(vectors[i]) : null);
    });
    await query(`insert into chunks (document_id, notebook_id, idx, content, tsv, embedding) values ${rowsSql.join(", ")}`, args);

    await query("update notebooks set source_count = (select count(*) from documents where notebook_id = $1), updated_at = now() where id = $1", [params.id]);

    return NextResponse.json({ id: docId, name, type: docType, size, chunk_count: parts.length }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
