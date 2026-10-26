import { Pool } from "pg";

/* Single pooled connection to Supabase Postgres (session pooler, IPv4).
   Reused across hot-reloads in dev via globalThis. */
const globalForDb = globalThis;

export const pool =
  globalForDb.__nbPool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
  });

if (!globalForDb.__nbPool) globalForDb.__nbPool = pool;

export const query = (text, params) => pool.query(text, params);
