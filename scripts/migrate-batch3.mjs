import pg from "pg";
import fs from "fs";

const env = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const url = (env.match(/^DATABASE_URL=(.+)$/m) || [])[1]?.trim().replace(/^["']|["']$/g, "");
if (!url) { console.error("no DATABASE_URL"); process.exit(1); }

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

await client.query(`alter table notebooks add column if not exists reasoning_model text`);

await client.query(`
  create table if not exists share_comments (
    id uuid primary key default gen_random_uuid(),
    token text not null,
    author text,
    body text not null,
    created_at timestamptz default now()
  )`);
await client.query(`create index if not exists idx_share_comments_token on share_comments(token, created_at)`);

await client.query(`
  create table if not exists usage_events (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null,
    notebook_id uuid,
    kind text,
    model text,
    in_tokens int default 0,
    out_tokens int default 0,
    created_at timestamptz default now()
  )`);
await client.query(`create index if not exists idx_usage_user on usage_events(user_id, created_at)`);

const { rows } = await client.query(`select column_name from information_schema.columns where table_name='notebooks' and column_name='reasoning_model'`);
console.log("MIGRATION OK · notebooks.reasoning_model:", rows.length ? "present" : "MISSING");
await client.end();
