# Insightra — project guide (read me first)

**Insightra** is a NotebookLM-inspired **agentic RAG** app: upload documents/links → chat with grounded, cited answers → turn sources into Studio artifacts (mind map, quiz, report, debate, knowledge graph, etc.). Plan-gated (Free/Pro/Team) with Razorpay billing.

> Formerly called "Agentic RAG". UI/design system is documented in **`DESIGN.md`** — read it before touching any styling.

---

## Stack
- **Next.js 14.2 App Router**, **JavaScript/JSX (NOT TypeScript)**, React 18
- **Supabase Postgres + pgvector** (session pooler, IPv4)
- **LangGraph** agent pipeline; **SSE** streaming for chat
- Multi-provider LLM router: Anthropic / Groq / Google (Gemini)
- Custom auth: bcryptjs + jose JWT (httpOnly cookie) + Next middleware
- Razorpay for billing (Stripe code also present as an alt)
- Styling: plain CSS in `styles/chat.css` + `styles/pages.css` (+ `public/theme.css`, `public/palette.css`), Bootstrap + Tabler Icons via CDN in `app/layout.js`

## Run it
```bash
npm run dev        # next dev (port set in .claude/launch.json — currently 3100; package.json default 3000)
npm run build      # production build — run this to verify everything compiles
```
- Dev server is launched via the **preview tool** using `.claude/launch.json` (name: `notebook-ui`).
- **Port note:** if 3000 is taken by another project, launch.json is set to 3100. Localhost port doesn't affect auth or Razorpay (URLs derive from request origin).

## Environment (`.env.local`)
```
DATABASE_URL=postgres://...            # Supabase session pooler
AUTH_SECRET=<random string>            # JWT signing + fallback encryption key
ENCRYPTION_KEY=<random string>         # (optional) encrypts stored API keys; falls back to AUTH_SECRET
RAZORPAY_KEY_ID=rzp_test_... / rzp_live_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...            # set when you add the webhook in Razorpay dashboard
# optional server-side LLM fallbacks (users normally bring their own keys in Settings):
ANTHROPIC_API_KEY= / GROQ_API_KEY= / GOOGLE_API_KEY= / OPENAI_API_KEY= / TAVILY_API_KEY=
```

## Directory map
```
app/                     routes (App Router)
  page.js                landing (bp-* classes)
  home/                  dashboard (components/Home.jsx)
  n/[id]/                notebook / chat (components/Notebook.jsx — the big one)
  settings/              components/Settings.jsx
  onboarding/            plan-selection (forced after register)
  docs/ terms/ privacy/ refund/   public content + legal
  error.js               global error boundary
  api/                   see below
components/              all UI + artifact renderers
lib/                     server + client logic (see below)
styles/                  chat.css, pages.css  (CLAUDE: most styling lives here)
public/                  theme.css, palette.css (loaded last → wins on tokens)
scripts/                 one-off node migration scripts
DESIGN.md                design system (paste into other chats to replicate look)
```

## Key `lib/` files
- `auth.js` — session/JWT (`getSession()`), `AUTH_SECRET`
- `db.js` — `query(sql, args)` against Supabase
- `llm.js` — provider router (`callLLM`, `providerFor`, `resolveKey` — decrypts stored keys)
- `agentGraph.js` — LangGraph agent (route→retrieve→grade→compress→generate→reflect)
- `agentApi.js` — client bridge to `/chat` SSE (`USE_BACKEND = true`)
- `rag.js`, `embed.js` — chunking + embeddings
- `plans.js` — **single source of truth for plan gating** (FREE_TOOLS set, `toolAllowed`, `notebookLimit`, `normalizePlan`)
- `crypto.js` — AES-256-GCM encrypt/decrypt for stored API keys (backward-compatible with plaintext)
- `rateLimit.js` — in-memory fixed-window limiter (chat 20/min, studio 15/min)
- `razorpay.js` / `checkout.js` — server client + client checkout flow; `stripe.js` — alt (unused unless keys set)
- `store.js`, `templates.js`, `md.js` — notebook CRUD, templates, markdown→HTML

## API routes (`app/api/`)
- `auth/*` — register/login/logout/me (me returns `{ plan, planSelected }`)
- `notebooks`, `notebooks/[id]` — CRUD (create enforces **Free = 3 notebooks**)
- `notebooks/[id]/chat` — SSE agentic answer (rate-limited, query≤4000 chars, per-doc retrieval coverage)
- `notebooks/[id]/studio` — generates artifacts; **enforces plan gating** + rate limit; SPECS object holds every tool
- `notebooks/[id]/sources` (+ `/[sid]`) — upload (≤20MB, whitelist), list, get text, delete
- `notebooks/[id]/scrape` — website crawl + YouTube transcript (best-effort)
- `settings` — encrypts API keys on save, masks on read
- `plan` — sets `plan` + `plan_selected` (used by onboarding + demo upgrade)
- `billing/razorpay/{order,verify,webhook}` — real payments (order → hosted checkout → HMAC verify; webhook backstop)
- `usage`, `ask-all`, `share/[token]/comments`

## Studio artifacts (how to add one)
1. `app/api/notebooks/[id]/studio/route.js` → add a `SPECS.<key>` with `instr` (JSON shape prompt) + `build(json)`.
2. `components/Notebook.jsx` → add to `FEATURES` (icon, title, tint, ink); add to `WIDE_ARTIFACTS` if wide; add to `INLINE_ARTIFACTS` if it should render in the chat thread instead of a modal.
3. Create a renderer `components/<Name>.jsx`, import it, add a `case` in the `Artifact` switch.
4. Add CSS in `styles/chat.css`. Add to `FREE_TOOLS` in `lib/plans.js` only if it's a free tool.
Analytical tools (contradiction/debate/knowledgegraph/interview) render **inline**; visual ones open in a modal.

## Plan gating (Free vs Pro/Team)
- Config: `lib/plans.js`. Free tools = mind map, flashcards, quiz, insights. Free notebook cap = 3.
- Enforced **both** client (locks + upgrade toast) **and** server (studio 403 `upgrade_required`, notebooks 403).
- Plan stored in `user_settings.plan`; `plan_selected` gates onboarding.
- Upgrade flow: `startCheckout()` (lib/checkout.js) → Razorpay if configured, else demo `UpgradeModal`.

## Common tasks
- **Wipe all users (fresh):** `node` script that `truncate table chunks, documents, messages, usage_events, share_comments, notebooks, user_settings, users restart identity cascade`. Read `DATABASE_URL` from `.env.local`, `ssl:{rejectUnauthorized:false}`.
- **DB migrations:** standalone node scripts using `pg` (see `scripts/`), reading `.env.local`.
- **Set a user to Pro:** `update user_settings set plan='pro' where user_id=(select id from users where email=$1)`.

## Gotchas (learned the hard way)
- **Supabase pooler goes slow** (180s+ requests) when connections get stale → **restart the dev server** to reset. Not a code bug.
- **CSS icon hides:** a rule like `.card i { display:none }` also hits nested action icons — scope with `> i` (direct child).
- **`form_input` doesn't trigger React onChange** in tests → set the value via the native setter + dispatch an `input` event, else controlled state stays empty.
- **Navigation after mutations:** prefer `window.location.href` over `router.push` when middleware/auth redirects are involved (router.push was flaky).
- **Warm theme scoping:** base theme tokens (theme.css) are cool gray. Warm cream+ink is applied by overriding tokens on scope roots: `.notebook-app`, `.hm`, `.st`, `.bp-page`, `.dp-page`, `.lg-page`. New top-level pages must re-declare the warm tokens (see DESIGN.md §1).
- **Razorpay test mode:** international cards are blocked by default — test with **Netbanking → Success** or **UPI `success@razorpay`**, not `4111...`.

## Production checklist (done / to-do)
- ✅ API keys encrypted at rest, rate limiting, error boundary, input/size limits, plan gating, legal pages
- ⬜ Live Razorpay KYC + `rzp_live_` keys + webhook secret in prod env
- ⬜ Set `ENCRYPTION_KEY` in prod (else keys can't decrypt if AUTH_SECRET changes)
- ⬜ Multi-instance rate limiting (swap in-memory for Upstash/DB) if scaling horizontally
