import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { chunkText } from "@/lib/rag";
import { embedTexts, toVectorLiteral } from "@/lib/embed";
import { resolveKey } from "@/lib/llm";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60; // Vercel: LLM + embedding calls can outlast the 10s default

async function extractText(file, ext) {
  const buf = Buffer.from(await file.arrayBuffer());
  if (ext === "pdf") {
    // pdf-parse v2 API: new PDFParse({ data }).getText()
    // The worker import must come first — it polyfills DOMMatrix & co. via
    // @napi-rs/canvas, which serverless runtimes (Vercel) don't provide.
    const { CanvasFactory } = await import("pdf-parse/worker");
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buf, CanvasFactory });
    const result = await parser.getText();
    return result?.text || "";
  }
  if (ext === "docx") {
    // .docx is a zip of XML — decoding it as UTF-8 yields binary junk
    const mammoth = (await import("mammoth")).default;
    const { value } = await mammoth.extractRawText({ buffer: buf });
    return value || "";
  }
  // txt, md, csv → decode as UTF-8 text (strip NULs, which Postgres rejects)
  return buf.toString("utf8").replace(/\u0000/g, "");
}

async function ownsNotebook(uid, nbId) {
  const { rows } = await query("select id from notebooks where id = $1 and user_id = $2", [nbId, uid]);
  return rows.length > 0;
}

// GET — list sources for a notebook
export async function GET(_req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await ownsNotebook(s.uid, params.id))) return NextResponse.json({ error: "not found" }, { status: 404 });
  const { rows } = await query(
    "select id, name, type, size, chunk_count from documents where notebook_id = $1 order by created_at",
    [params.id]
  );
  return NextResponse.json(rows);
}

// POST — upload a file (multipart), extract, chunk, store
export async function POST(req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await ownsNotebook(s.uid, params.id))) return NextResponse.json({ error: "not found" }, { status: 404 });
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") return NextResponse.json({ error: "no file" }, { status: 400 });

    const name = file.name || "document";
    const ext = (name.split(".").pop() || "txt").toLowerCase();
    const size = file.size || 0;

    const MAX_BYTES = 20 * 1024 * 1024; // 20 MB
    const ALLOWED = ["pdf", "docx", "txt", "csv", "md"];
    if (!ALLOWED.includes(ext)) return NextResponse.json({ error: "bad_type", message: `Unsupported file type “.${ext}”. Use PDF, DOCX, TXT, CSV or Markdown.` }, { status: 415 });
    if (size > MAX_BYTES) return NextResponse.json({ error: "too_large", message: `“${name}” is ${(size / 1e6).toFixed(1)} MB — the limit is 20 MB.` }, { status: 413 });

    let text = "";
    try {
      text = await extractText(file, ext);
    } catch (e) {
      return NextResponse.json({ error: `Could not read ${name}: ${e.message}` }, { status: 422 });
    }

    const parts = chunkText(text);
    if (!parts.length) return NextResponse.json({ error: "No extractable text found in the file." }, { status: 422 });

    const { rows: docRows } = await query(
      "insert into documents (notebook_id, user_id, name, type, size, chunk_count) values ($1,$2,$3,$4,$5,$6) returning id",
      [params.id, s.uid, name, ext, size, parts.length]
    );
    const docId = docRows[0].id;

    // semantic embeddings (if the user has a Google/OpenAI key); null → FTS-only
    await query("insert into user_settings (user_id) values ($1) on conflict do nothing", [s.uid]);
    const { rows: setRows } = await query("select google_key, openai_key from user_settings where user_id = $1", [s.uid]);
    const cfg = setRows[0] || {};
    const embedCfg = { google_key: resolveKey(cfg, "google"), openai_key: resolveKey(cfg, "openai") };
    const vectors = await embedTexts(parts, embedCfg);

    // bulk insert chunks with FTS + optional embedding (5 params/row; content used twice)
    const rowsSql = [];
    const args = [];
    parts.forEach((content, i) => {
      const b = i * 5;
      rowsSql.push(`($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, to_tsvector('english', $${b + 4}), $${b + 5}::vector)`);
      args.push(docId, params.id, i, content, vectors && vectors[i] ? toVectorLiteral(vectors[i]) : null);
    });
    await query(
      `insert into chunks (document_id, notebook_id, idx, content, tsv, embedding) values ${rowsSql.join(", ")}`,
      args
    );

    await query("update notebooks set source_count = (select count(*) from documents where notebook_id = $1), updated_at = now() where id = $1", [params.id]);

    return NextResponse.json({ id: docId, name, type: ext, size, chunk_count: parts.length }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// DELETE — remove a source (?sid=)
export async function DELETE(req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sid = new URL(req.url).searchParams.get("sid");
  if (!sid) return NextResponse.json({ error: "sid required" }, { status: 400 });
  await query("delete from documents where id = $1 and user_id = $2", [sid, s.uid]);
  await query("update notebooks set source_count = (select count(*) from documents where notebook_id = $1) where id = $1", [params.id]);
  return NextResponse.json({ ok: true });
}
