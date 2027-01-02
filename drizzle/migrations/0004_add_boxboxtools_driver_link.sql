ALTER TABLE public.drivers ADD COLUMN boxboxtools_driver_id text;
ALTER TABLE public.drivers ADD CONSTRAINT drivers_boxboxtools_id_format CHECK (boxboxtools_driver_id IS NULL OR (length(boxboxtools_driver_id) BETWEEN 1 AND 128 AND boxboxtools_driver_id ~ '^[A-Za-z0-9_-]+$'));
CREATE UNIQUE INDEX drivers_boxboxtools_driver_id_unique ON public.drivers(boxboxtools_driver_id) WHERE boxboxtools_driver_id IS NOT NULL;
COMMENT ON COLUMN public.drivers.boxboxtools_driver_id IS 'Public stable Box Box Tools driver identifier; one-to-one optional link.';