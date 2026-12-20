-- DevPath Production Database Schema (Supabase PostgreSQL)
-- Run this script in the Supabase SQL Editor for the DevPath project.
-- The backend connects using the pooled PostgreSQL connection string (DATABASE_URL).
-- The student SQL practice playground runs strictly inside browser-local SQLite (sql.js)
-- and never connects to this database.

CREATE TABLE IF NOT EXISTS dp_users (
  name text PRIMARY KEY CHECK (name ~ '^[a-z0-9_]{3,24}$'),
  hash text NOT NULL,
  blocked boolean NOT NULL DEFAULT false,
  created timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dp_wins (
  name text NOT NULL REFERENCES dp_users(name) ON DELETE CASCADE,
  lesson text NOT NULL,
  created timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (name, lesson)
);

CREATE TABLE IF NOT EXISTS dp_bookmarks (
  name text NOT NULL REFERENCES dp_users(name) ON DELETE CASCADE,
  lesson text NOT NULL,
  created timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (name, lesson)
);

-- dp_sessions.name intentionally has no FK to dp_users because the admin account
-- is configured via server environment variables (ADMIN_ID / ADMIN_PASSWORD).
CREATE TABLE IF NOT EXISTS dp_sessions (
  token text PRIMARY KEY,
  name text NOT NULL,
  admin boolean NOT NULL DEFAULT false,
  expires timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS dp_limits (
  ip text PRIMARY KEY,
  attempts int NOT NULL DEFAULT 1 CHECK (attempts >= 0),
  until_at timestamptz NOT NULL
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_dp_users_created ON dp_users (created DESC);
CREATE INDEX IF NOT EXISTS idx_dp_users_active ON dp_users (name) WHERE NOT blocked;
CREATE INDEX IF NOT EXISTS idx_dp_wins_name ON dp_wins (name);
CREATE INDEX IF NOT EXISTS idx_dp_bookmarks_name ON dp_bookmarks (name);
CREATE INDEX IF NOT EXISTS idx_dp_sessions_name ON dp_sessions (name);
CREATE INDEX IF NOT EXISTS idx_dp_sessions_expires ON dp_sessions (expires);
CREATE INDEX IF NOT EXISTS idx_dp_limits_until_at ON dp_limits (until_at);

-- Lock down all tables against unauthorized public access via Supabase Data API (PostgREST).
-- With RLS enabled and no policies defined, anon and authenticated API roles have no access.
-- The server backend connects with the database owner role over TLS and retains full access.
ALTER TABLE dp_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dp_wins ENABLE ROW LEVEL SECURITY;
ALTER TABLE dp_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE dp_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE dp_limits ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  REVOKE ALL ON TABLE dp_users, dp_wins, dp_bookmarks, dp_sessions, dp_limits FROM PUBLIC;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE dp_users, dp_wins, dp_bookmarks, dp_sessions, dp_limits FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE dp_users, dp_wins, dp_bookmarks, dp_sessions, dp_limits FROM authenticated;
  END IF;
END
$$;
