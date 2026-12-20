DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'j360_listings_data_max_2mb'
      AND conrelid = 'public.j360_listings'::regclass
  ) THEN
    EXECUTE 'ALTER TABLE public.j360_listings
      ADD CONSTRAINT j360_listings_data_max_2mb
      CHECK (data IS NOT NULL AND octet_length(data::text) <= 2000000)';
  END IF;
END
$migration$;
