-- Migration for existing mb_fingerprints tables:
-- dedupe fingerprints, then enforce UNIQUE(fingerprint).

-- Keep the earliest row per fingerprint; soft-delete the rest when possible
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY fingerprint
      ORDER BY id ASC
    ) AS rn
  FROM public.mb_fingerprints
  WHERE fingerprint IS NOT NULL
)
UPDATE public.mb_fingerprints AS t
SET deleted_at = COALESCE(t.deleted_at, now())
FROM ranked
WHERE t.id = ranked.id
  AND ranked.rn > 1
  AND t.deleted_at IS NULL;

-- Hard-remove remaining duplicates that would still block UNIQUE
-- (e.g. already soft-deleted copies of the same fingerprint)
DELETE FROM public.mb_fingerprints AS t
USING (
  SELECT id
  FROM (
    SELECT
      id,
      ROW_NUMBER() OVER (
        PARTITION BY fingerprint
        ORDER BY id ASC
      ) AS rn
    FROM public.mb_fingerprints
    WHERE fingerprint IS NOT NULL
  ) d
  WHERE d.rn > 1
) AS dup
WHERE t.id = dup.id;

-- Reject empty fingerprints before NOT NULL / UNIQUE
DELETE FROM public.mb_fingerprints WHERE fingerprint IS NULL OR btrim(fingerprint) = '';

ALTER TABLE public.mb_fingerprints
  ALTER COLUMN fingerprint SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'mb_fingerprints_fingerprint_key'
      AND conrelid = 'public.mb_fingerprints'::regclass
  ) THEN
    ALTER TABLE public.mb_fingerprints
      ADD CONSTRAINT mb_fingerprints_fingerprint_key UNIQUE (fingerprint);
  END IF;
END $$;
