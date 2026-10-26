/* Compact, dependency-free Markdown → HTML for chat answers.
   Handles headings, bold/italic, inline code, code fences, links,
   [n] citations, ordered/unordered lists, tables and blockquotes. */

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

function inline(s) {
  return s
    .replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\[(\d+)\]/g, '<a class="nb-cite" href="#">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/(^|\s)_([^_\n]+)_(?=\s|$|[.,!?])/g, "$1<em>$2</em>");
}

export function renderMarkdown(md) {
  if (!md) return "";
  const lines = String(md).replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;
  const isBlockStart = (l) => /^(#{1,4}\s|>\s?|\s*[-*]\s|\s*\d+\.\s|```)/.test(l) || l.includes("|");

  while (i < lines.length) {
    const line = lines[i];

    if (/^```/.test(line)) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++;
      out.push(`<pre class="nb-code"><code>${esc(buf.join("\n"))}</code></pre>`);
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]+$/.test(lines[i + 1])) {
      const row = (l) => l.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());
      const header = row(line);
      i += 2;
      let t = '<table class="nb-md-table"><thead><tr>' + header.map((h) => `<th>${inline(esc(h))}</th>`).join("") + "</tr></thead><tbody>";
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        t += "<tr>" + row(lines[i]).map((c) => `<td>${inline(esc(c))}</td>`).join("") + "</tr>";
        i++;
      }
      out.push(t + "</tbody></table>");
      continue;
    }

    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) { const lvl = Math.min(6, h[1].length + 2); out.push(`<h${lvl} class="nb-md-h">${inline(esc(h[2]))}</h${lvl}>`); i++; continue; }

    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, "")); i++; }
      out.push(`<blockquote class="nb-md-q">${inline(esc(buf.join(" ")))}</blockquote>`);
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, "")); i++; }
      out.push('<ul class="nb-md-ul">' + items.map((it) => `<li>${inline(esc(it))}</li>`).join("") + "</ul>");
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, "")); i++; }
      out.push('<ol class="nb-md-ol">' + items.map((it) => `<li>${inline(esc(it))}</li>`).join("") + "</ol>");
      continue;
    }

    if (!line.trim()) { i++; continue; }

    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) { buf.push(lines[i]); i++; }
    out.push(`<p>${inline(esc(buf.join(" ")))}</p>`);
  }
  return out.join("");
}
