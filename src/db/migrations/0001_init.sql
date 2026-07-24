CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS specs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id text NOT NULL,
  commit_sha text,
  anchored boolean NOT NULL,
  source_skill text,
  title text NOT NULL,
  decision text NOT NULL,
  rationale text NOT NULL,
  alternatives_rejected jsonb NOT NULL DEFAULT '[]'::jsonb,
  tags text[] NOT NULL DEFAULT '{}',
  body_md text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  search_tsv tsvector GENERATED ALWAYS AS (
    to_tsvector('simple',
      coalesce(title, '') || ' ' || coalesce(decision, '') || ' ' || coalesce(rationale, ''))
  ) STORED
);

CREATE INDEX IF NOT EXISTS specs_search_tsv_idx ON specs USING GIN (search_tsv);
CREATE INDEX IF NOT EXISTS specs_project_created_idx ON specs (project_id, created_at DESC);
