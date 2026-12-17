// Database access behind one small interface.
//   DATABASE_URL empty  → PGlite: real PostgreSQL running inside the app, data in .data/pg (local development)
//   DATABASE_URL set    → a normal PostgreSQL server (production)
// The SQL is identical for both, so moving to production is configuration only.
import path from "node:path";

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}

const SCHEMA = `
create table if not exists published_plates (
  id          text primary key,
  revoke_hash text not null,
  snapshot    jsonb not null,
  image_key   text not null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  revoked_at  timestamptz
);
create index if not exists published_plates_expires on published_plates (expires_at);
`;

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  let db: Db;
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    db = { query: async (sql, params) => (await pool.query(sql, params as unknown[])).rows };
    await pool.query(SCHEMA);
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite(path.join(process.env.DATA_DIR || path.join(process.cwd(), ".data"), "pg"));
    await pg.exec(SCHEMA);
    db = { query: async (sql, params) => (await pg.query(sql, params as unknown[])).rows as never };
  }
  return db;
}

// one connection per server process, also across hot reloads in development
const g = globalThis as unknown as { __mfpDb?: Promise<Db> };
export function getDb(): Promise<Db> {
  if (!g.__mfpDb) {
    g.__mfpDb = connect().catch((e) => {
      g.__mfpDb = undefined;
      throw e;
    });
  }
  return g.__mfpDb;
}
