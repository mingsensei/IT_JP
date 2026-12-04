BEGIN;

CREATE SCHEMA IF NOT EXISTS itnihongo;
REVOKE ALL ON SCHEMA itnihongo FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS itnihongo.progress (
  key_hash text PRIMARY KEY CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE itnihongo.progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE itnihongo.progress FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'itnihongo_app') THEN
    CREATE ROLE itnihongo_app LOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (
    SELECT FROM pg_policies
    WHERE schemaname = 'itnihongo' AND tablename = 'progress' AND policyname = 'workspace_runtime'
  ) THEN
    CREATE POLICY workspace_runtime ON itnihongo.progress TO itnihongo_app USING (true) WITH CHECK (true);
  END IF;
END $$;

GRANT USAGE ON SCHEMA itnihongo TO itnihongo_app;
GRANT SELECT ON itnihongo.progress TO itnihongo_app;
GRANT UPDATE (snapshot, revision, updated_at) ON itnihongo.progress TO itnihongo_app;

COMMIT;
