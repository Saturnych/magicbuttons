-- Harden RLS / grants for existing mb_fingerprints tables.
-- Keeps service_role (server) access; closes open Data API policies.

DROP POLICY IF EXISTS "authenticated can insert on mb_fingerprints" ON public.mb_fingerprints;
DROP POLICY IF EXISTS "authenticated can update on mb_fingerprints" ON public.mb_fingerprints;
DROP POLICY IF EXISTS "authenticated can select from mb_fingerprints" ON public.mb_fingerprints;

REVOKE ALL ON TABLE public.mb_fingerprints FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.mb_fingerprints TO postgres, service_role;
GRANT USAGE, SELECT ON SEQUENCE public.mb_fingerprints_id_seq TO postgres, service_role;

ALTER TABLE public.mb_fingerprints enable row level security;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'mb_fingerprints_fingerprint_format'
      AND conrelid = 'public.mb_fingerprints'::regclass
  ) THEN
    ALTER TABLE public.mb_fingerprints
      ADD CONSTRAINT mb_fingerprints_fingerprint_format CHECK (
        char_length(fingerprint) BETWEEN 8 AND 256
        AND fingerprint ~ '^[A-Za-z0-9_-]+$'
      );
  END IF;
END $$;
