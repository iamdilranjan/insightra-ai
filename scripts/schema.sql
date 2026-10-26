-- Insightra database schema (exported from the live database).
-- Run once on a fresh Supabase project: SQL Editor → paste → Run.

create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";
create extension if not exists "vector";

create table if not exists chunks (
  id uuid default gen_random_uuid() not null,
  document_id uuid not null,
  notebook_id uuid not null,
  idx integer not null,
  content text not null,
  tsv tsvector,
  embedding vector(768),
  constraint chunks_pkey PRIMARY KEY (id)
);

create table if not exists documents (
  id uuid default gen_random_uuid() not null,
  notebook_id uuid not null,
  user_id uuid not null,
  name text not null,
  type text default 'txt'::text not null,
  size integer default 0 not null,
  chunk_count integer default 0 not null,
  created_at timestamp with time zone default now() not null,
  constraint documents_pkey PRIMARY KEY (id)
);

create table if not exists messages (
  id uuid default gen_random_uuid() not null,
  notebook_id uuid not null,
  user_id uuid not null,
  role text not null,
  content text default ''::text not null,
  sources jsonb default '[]'::jsonb not null,
  trace jsonb default '[]'::jsonb not null,
  created_at timestamp with time zone default now() not null,
  constraint messages_pkey PRIMARY KEY (id)
);

create table if not exists notebooks (
  id uuid default gen_random_uuid() not null,
  title text default 'Untitled notebook'::text not null,
  template text default 'blank'::text,
  cover text default 'primary'::text,
  source_count integer default 0 not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  user_id uuid,
  share_id text,
  reasoning_model text,
  constraint notebooks_pkey PRIMARY KEY (id)
);

create table if not exists share_comments (
  id uuid default gen_random_uuid() not null,
  token text not null,
  author text,
  body text not null,
  created_at timestamp with time zone default now(),
  constraint share_comments_pkey PRIMARY KEY (id)
);

create table if not exists usage_events (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  notebook_id uuid,
  kind text,
  model text,
  in_tokens integer default 0,
  out_tokens integer default 0,
  created_at timestamp with time zone default now(),
  constraint usage_events_pkey PRIMARY KEY (id)
);

create table if not exists user_settings (
  user_id uuid not null,
  reasoning_model text default 'claude-opus-4-8'::text not null,
  utility_model text default 'claude-haiku-4-5-20251001'::text not null,
  temperature real default 0.2 not null,
  max_tokens integer default 1024 not null,
  top_k integer default 8 not null,
  hybrid_search boolean default true not null,
  web_fallback boolean default true not null,
  reflection boolean default true not null,
  max_loops integer default 2 not null,
  anthropic_key text,
  openai_key text,
  tavily_key text,
  groq_key text,
  google_key text,
  updated_at timestamp with time zone default now() not null,
  plan text default 'free'::text,
  plan_selected boolean default false,
  stripe_customer_id text,
  constraint user_settings_pkey PRIMARY KEY (user_id)
);

create table if not exists users (
  id uuid default gen_random_uuid() not null,
  email text not null,
  password_hash text not null,
  created_at timestamp with time zone default now() not null,
  constraint users_email_key UNIQUE (email),
  constraint users_pkey PRIMARY KEY (id)
);

alter table chunks add constraint chunks_document_id_fkey FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE;
alter table documents add constraint documents_notebook_id_fkey FOREIGN KEY (notebook_id) REFERENCES notebooks(id) ON DELETE CASCADE;
alter table documents add constraint documents_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
alter table messages add constraint messages_notebook_id_fkey FOREIGN KEY (notebook_id) REFERENCES notebooks(id) ON DELETE CASCADE;
alter table messages add constraint messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
alter table notebooks add constraint notebooks_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
alter table user_settings add constraint user_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

create index if not exists chunks_emb_idx ON public.chunks USING hnsw (embedding vector_cosine_ops);
create index if not exists chunks_nb_idx ON public.chunks USING btree (notebook_id);
create index if not exists chunks_tsv_idx ON public.chunks USING gin (tsv);
create index if not exists documents_nb_idx ON public.documents USING btree (notebook_id);
create index if not exists messages_nb_idx ON public.messages USING btree (notebook_id, created_at);
create unique index if not exists notebooks_share_id_idx ON public.notebooks USING btree (share_id);
create index if not exists notebooks_updated_idx ON public.notebooks USING btree (updated_at DESC);
create index if not exists idx_share_comments_token ON public.share_comments USING btree (token, created_at);
create index if not exists idx_usage_user ON public.usage_events USING btree (user_id, created_at);
