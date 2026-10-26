<p align="center">
  <img src="public/brand/wordmark.png" alt="Insightra" height="64" />
</p>

<p align="center">
  <b>Chat with your documents.</b><br/>
  An agentic RAG workspace that routes, retrieves, grades its own sources and self-corrects before it answers — every claim cited back to your files.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-14-black?logo=next.js" />
  <img src="https://img.shields.io/badge/LangGraph-agent-1c3c3c" />
  <img src="https://img.shields.io/badge/Postgres-pgvector-336791?logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Deploy-Vercel-000?logo=vercel" />
</p>

<p align="center">
  <a href="https://insightra-ai.vercel.app"><img src="https://img.shields.io/badge/%F0%9F%9A%80%20Live%20Demo-insightra--ai.vercel.app-16150f?style=for-the-badge" alt="Live demo" /></a>
</p>

<p align="center">
  <b>👉 Try it live: <a href="https://insightra-ai.vercel.app">https://insightra-ai.vercel.app</a></b>
</p>

[![Insightra landing page](docs/screenshots/landing-hero.png)](https://insightra-ai.vercel.app)

---

## What it does

Insightra is a NotebookLM-style app: upload PDFs, docs or links into a **notebook**, ask questions, and get **grounded, cited answers**. Then turn the same sources into **Studio artifacts** — mind maps, flashcards, quizzes, reports, debates, knowledge graphs and more.

- **Grounded answers** — every claim links to the exact source chunk.
- **Agentic reasoning** — a LangGraph pipeline that routes → rewrites → retrieves → grades → compresses → generates → reflects, and retries until the answer is grounded.
- **Hybrid search** — pgvector semantic search + Postgres full-text, fused with Reciprocal Rank Fusion.
- **13 Studio tools** — audio overview, mind map, report, flashcards, quiz, infographic, key insights, compare, contradictions, debate, knowledge graph, interview and comic.
- **Bring your own key** — Anthropic (Claude), Groq (Llama) or Google (Gemini); keys are encrypted at rest (AES-256-GCM).
- **Sources** — PDF, DOCX, TXT, CSV, Markdown, pasted text, website crawl and YouTube transcripts.
- **Sharing** — public read-only share links with comments.
- **Plans & billing** — Free / Pro / Team gating enforced on client and server, Razorpay checkout.

## Screenshots

**Notebook — sources on the left, cited chat on the right**

![Notebook](docs/screenshots/notebook.png)

**Studio — turn your sources into 13 kinds of artifacts**

![Studio menu](docs/screenshots/studio-menu.png)

| Dashboard | Settings — plans, models & API keys |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Settings](docs/screenshots/settings.png) |

### Landing page

| Studio tools | Production RAG pipeline |
|---|---|
| ![Studio tools](docs/screenshots/studio-tools.png) | ![RAG concepts](docs/screenshots/rag-pipeline.png) |

| Agent reasoning loop | Pricing |
|---|---|
| ![Agent flow](docs/screenshots/agent-flow.png) | ![Pricing](docs/screenshots/pricing.png) |

| Log in | Sign up |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

**Documentation page**

![Docs](docs/screenshots/docs.png)

<details>
<summary>Full landing page</summary>

![Full landing page](docs/screenshots/landing-full.jpg)

</details>

## Tech stack

| Layer | Tech |
|---|---|
| Framework | Next.js 14 (App Router), React 18, JavaScript |
| Agent | LangGraph (`@langchain/langgraph`), SSE streaming |
| LLMs | Anthropic, Groq, Google Gemini (multi-provider router in `lib/llm.js`) |
| Embeddings | Gemini `text-embedding-004` or OpenAI `text-embedding-3-small` (768-d) |
| Database | Supabase Postgres + pgvector |
| Auth | bcryptjs + JWT (jose) in an httpOnly cookie, Next middleware |
| Payments | Razorpay (Stripe code included as an alternative) |
| Styling | Plain CSS (`styles/`), Bootstrap + Tabler Icons |

## Project structure

```
app/                  routes (App Router) + API routes in app/api
  page.js             landing page
  home/               dashboard
  n/[id]/             notebook (chat + sources + studio)
  api/                auth, notebooks, chat (SSE), studio, sources, scrape, billing, settings
components/           UI + Studio artifact renderers
lib/                  agentGraph, llm router, rag/embeddings, auth, plans, crypto, rate limiting
styles/               chat.css, pages.css
public/brand/         logo assets
scripts/schema.sql    database schema
```

## Run locally

**1. Install**

```bash
git clone https://github.com/iamdilranjan/insightra-ai.git
cd insightra-ai
npm install
```

**2. Database** — create a free [Supabase](https://supabase.com) project, open **SQL Editor**, paste [`scripts/schema.sql`](scripts/schema.sql) and run it.

**3. Environment** — copy `.env.example` to `.env.local` and fill it in:

```bash
cp .env.example .env.local
```

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | ✅ | Supabase → Connect → **Session pooler** URI |
| `AUTH_SECRET` | ✅ | Long random string (signs sessions) |
| `ENCRYPTION_KEY` | recommended | Encrypts users' stored API keys |
| `NEXT_PUBLIC_SITE_URL` | recommended | Your public URL (for share/OG links) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | optional | Real payments; without them upgrades use a demo modal |
| `GROQ_API_KEY`, `GOOGLE_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `TAVILY_API_KEY` | optional | Server-side fallback keys — users can add their own in Settings |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

**4. Start**

```bash
npm run dev
```

Open http://localhost:3000, create an account, then in **Settings** add an API key and pick a matching reasoning model (the default is Claude — choose a Llama model for a free Groq key, or Gemini for a free Google key). Create a notebook, upload a document and start asking.

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/iamdilranjan/insightra-ai&env=DATABASE_URL,AUTH_SECRET,ENCRYPTION_KEY&envDescription=Supabase%20session%20pooler%20URL%20and%20two%20random%20secrets)

1. Run `scripts/schema.sql` on your Supabase project (step 2 above).
2. Click **Deploy with Vercel** (or **Add New → Project → Import** this repo). Framework preset: **Next.js**, no build settings to change.
3. Add the environment variables from the table above.
4. After the first deploy, set `NEXT_PUBLIC_SITE_URL` to your Vercel URL and redeploy.
5. Using Razorpay? Point the webhook to `https://<your-domain>/api/billing/razorpay/webhook`.

**Vercel notes**

- Long-running routes (chat, studio, uploads, scraping) set `maxDuration = 60`.
- Vercel limits request bodies to **4.5 MB**, so uploads larger than that fail on Vercel even though the app allows 20 MB.
- Rate limiting is in-memory, so it is per instance. Swap `lib/rateLimit.js` for Upstash/Redis if you need strict global limits.

## Scripts

```bash
npm run dev      # development server
npm run build    # production build
npm run start    # serve the production build
```

## License

All rights reserved © Insightra.
