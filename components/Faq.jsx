"use client";
import { useState } from "react";

const ITEMS = [
  { q: "How does the agent avoid making things up?", a: "Every answer is grounded in your selected sources. The agent retrieves, grades and compresses relevant chunks, then reflects on its own answer — retrying retrieval if it isn't fully supported. Each claim is cited back to the document." },
  { q: "What file types can I upload?", a: "PDF, DOCX, TXT, CSV and Markdown. You can also paste a website URL and the agent will scrape and index the page's readable text as a source." },
  { q: "Is this real RAG or a demo?", a: "It's a real pipeline built on LangGraph with hybrid search (semantic + keyword with reciprocal rank fusion), document grading, contextual compression and self-reflection — the techniques used in production retrieval systems." },
  { q: "Do I need my own API keys?", a: "You can add your own model and embedding keys in Settings, or the app can fall back to the owner's configured keys. Without an embedding key it still works using keyword search." },
  { q: "Where is my data stored?", a: "Documents and chunks live in a Postgres database with pgvector for semantic search. Your sources stay scoped to your account and notebooks." },
  { q: "Can I turn my documents into study material?", a: "Yes — the Studio generates mind maps, flashcards, scored quizzes, poster infographics, analyst reports and key-insight briefs, all from your actual sources and downloadable." },
];

export default function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <div className="sx-faq">
      {ITEMS.map((it, i) => (
        <div className={"sx-faq-item" + (open === i ? " open" : "")} key={i}>
          <button className="sx-faq-q" onClick={() => setOpen(open === i ? -1 : i)}>
            <span>{it.q}</span>
            <i className={"ti " + (open === i ? "ti-minus" : "ti-plus")} />
          </button>
          <div className="sx-faq-a"><p>{it.a}</p></div>
        </div>
      ))}
    </div>
  );
}
