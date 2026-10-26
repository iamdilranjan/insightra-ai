-- Insightra database schema.
-- Run once on a fresh Supabase project: SQL Editor → paste this file → Run.
-- Safe to re-run (everything is "if not exists").

create extension if not exists vector;
create extension if not exists pgcrypto;

create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  password_hash text not null,
  created_at    timestamptz not null default now()
);

create table if not exists user_settings (
  user_id            uuid primary key references users(id) on delete cascade,
  plan               text not null default 'free',
  plan_selected      boolean not null default false,
  stripe_customer_id text,
  reasoning_model    text default 'llama-3.3-70b-versatile',
  utility_model      text default 'llama-3.1-8b-instant',
  temperature        real default 0.2,
  max_tokens         int default 1024,
  top_k              int default 8,
  hybrid_search      boolean default true,
  web_fallback       boolean default false,
  reflection         boolean default true,
  max_loops          int default 1,
  -- API keys are stored AES-256-GCM encrypted (lib/crypto.js)
  anthropic_key      text,
  openai_key         text,
  groq_key           text,
  google_key         text,
  tavily_key         text,
  updated_at         timestamptz default now()
);

create table if not exists notebooks (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references users(id) on delete cascade,
  title           text not null default 'Untitled notebook',
  template        text,
  cover           text,
  source_count    int not null default 0,
  reasoning_model text,
  share_id        text unique,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists idx_notebooks_user on notebooks(user_id, updated_at desc);

create table if not exists documents (
  id          uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references notebooks(id) on delete cascade,
  user_id     uuid not null references users(id) on delete cascade,
  name        text not null,
  type        text,
  size        bigint,
  chunk_count int default 0,
  created_at  timestamptz not null default now()
);
create index if not exists idx_documents_notebook on documents(notebook_id, created_at);

create table if not exists chunks (
  id          uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  notebook_id uuid not null references notebooks(id) on delete cascade,
  idx         int not null,
  content     text not null,
  tsv         tsvector,
  embedding   vector(768)        -- Gemini text-embedding-004 / OpenAI 3-small @ 768 dims
);
create index if not exists idx_chunks_notebook on chunks(notebook_id);
create index if not exists idx_chunks_document on chunks(document_id, idx);
create index if not exists idx_chunks_tsv on chunks using gin(tsv);
create index if not exists idx_chunks_embedding on chunks using hnsw (embedding vector_cosine_ops);

create table if not exists messages (
  id          uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references notebooks(id) on delete cascade,
  user_id     uuid not null references users(id) on delete cascade,
  role        text not null,
  content     text not null default '',
  sources     jsonb default '[]',
  trace       jsonb default '[]',
  created_at  timestamptz not null default now()
);
create index if not exists idx_messages_notebook on messages(notebook_id, created_at);

create table if not exists usage_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null,
  notebook_id uuid,
  kind        text,
  model       text,
  in_tokens   int default 0,
  out_tokens  int default 0,
  created_at  timestamptz default now()
);
create index if not exists idx_usage_user on usage_events(user_id, created_at);

create table if not exists share_comments (
  id         uuid primary key default gen_random_uuid(),
  token      text not null,
  author     text,
  body       text not null,
  created_at timestamptz default now()
);
create index if not exists idx_share_comments_token on share_comments(token, created_at);
