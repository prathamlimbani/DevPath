import pg from "pg";
let database;
function buildPoolConfig(connectionString) {
  const config = {
    connectionString,
    max: 3,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 10000,
  };
  try {
    const url = new URL(connectionString);
    const isLocal = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
    const sslmode = url.searchParams.get("sslmode");
    if (!isLocal && sslmode !== "disable" && sslmode !== "verify-full") {
      // Avoid pg-connection-string overriding explicit ssl options when sslmode=require
      url.searchParams.delete("sslmode");
      config.connectionString = url.toString();
      config.ssl = { rejectUnauthorized: false };
    }
  } catch {
    // Fall back to raw connectionString if URL parsing fails
  }
  return config;
}
async function init() {
  let db;
  if (process.env.DATABASE_URL) {
    db = new pg.Pool(buildPoolConfig(process.env.DATABASE_URL));
    db.on("error", () => console.error("Database disconnected"));
  } else {
    if (process.env.VERCEL || process.env.NODE_ENV === "production")
      throw Error("Missing DATABASE_URL");
    const { PGlite } = await import("@electric-sql/pglite");
    db = new PGlite(process.env.TEST_DB ? "memory://" : ".local-db");
  }
  await db.query(`CREATE TABLE IF NOT EXISTS dp_users(
    name text PRIMARY KEY CHECK (name ~ '^[a-z0-9_]{3,24}$'),
    hash text NOT NULL,
    blocked boolean NOT NULL DEFAULT false,
    created timestamptz NOT NULL DEFAULT now()
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS dp_wins(
    name text NOT NULL REFERENCES dp_users(name) ON DELETE CASCADE,
    lesson text NOT NULL,
    created timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(name, lesson)
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS dp_bookmarks(
    name text NOT NULL REFERENCES dp_users(name) ON DELETE CASCADE,
    lesson text NOT NULL,
    created timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(name, lesson)
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS dp_sessions(
    token text PRIMARY KEY,
    name text NOT NULL,
    admin boolean NOT NULL DEFAULT false,
    expires timestamptz NOT NULL
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS dp_limits(
    ip text PRIMARY KEY,
    attempts int NOT NULL DEFAULT 1 CHECK (attempts >= 0),
    until_at timestamptz NOT NULL
  )`);
  await db.query(
    "CREATE INDEX IF NOT EXISTS idx_dp_users_created ON dp_users (created DESC)",
  );
  await db.query(
    "CREATE INDEX IF NOT EXISTS idx_dp_sessions_name ON dp_sessions (name)",
  );
  await db.query(
    "CREATE INDEX IF NOT EXISTS idx_dp_sessions_expires ON dp_sessions (expires)",
  );
  await db.query(
    "CREATE INDEX IF NOT EXISTS idx_dp_limits_until_at ON dp_limits (until_at)",
  );
  return db;
}
export async function query(sql, ...args) {
  database ??= init().catch((e) => {
    database = null;
    throw e;
  });
  return (await (await database).query(sql, args)).rows;
}
export async function closeDatabase() {
  if (database) {
    const db = await database;
    if (db.end) await db.end();
    else await db.close();
    database = null;
  }
}
