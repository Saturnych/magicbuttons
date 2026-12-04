-- mb_fingerprints — bootstrap (idempotent)
-- Creates table, constraints, index, grants and RLS.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.mb_fingerprints (
  id BIGSERIAL NOT NULL,
  uid uuid NOT NULL DEFAULT gen_random_uuid(),
  fingerprint TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE NULL,
  CONSTRAINT mb_fingerprints_pkey PRIMARY KEY (id),
  CONSTRAINT mb_fingerprints_uid_key UNIQUE (uid),
  CONSTRAINT mb_fingerprints_fingerprint_key UNIQUE (fingerprint),
  CONSTRAINT mb_fingerprints_fingerprint_format CHECK (
    char_length(fingerprint) BETWEEN 8 AND 256
    AND fingerprint ~ '^[A-Za-z0-9_-]+$'
  )
);

CREATE INDEX IF NOT EXISTS mb_fingerprints_fp_idx
  ON public.mb_fingerprints (fingerprint);

CREATE INDEX IF NOT EXISTS mb_fingerprints_deleted_at_idx
  ON public.mb_fingerprints (deleted_at)
  WHERE deleted_at IS NULL;

-- Access: server uses service_role (bypasses RLS). Deny Data API for anon/authenticated.
REVOKE ALL ON TABLE public.mb_fingerprints FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.mb_fingerprints TO postgres, service_role;
GRANT USAGE, SELECT ON SEQUENCE public.mb_fingerprints_id_seq TO postgres, service_role;

ALTER TABLE public.mb_fingerprints ENABLE ROW LEVEL SECURITY;

-- No policies for anon/authenticated => denied via PostgREST.
-- service_role bypasses RLS.
