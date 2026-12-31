CREATE TABLE public.driver_team_stints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'race',
  start_year integer NOT NULL,
  end_year integer,
  start_race_id uuid REFERENCES public.races(id) ON DELETE SET NULL,
  end_race_id uuid REFERENCES public.races(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT driver_team_stints_role_check CHECK (role IN ('race', 'reserve')),
  CONSTRAINT driver_team_stints_start_year_check CHECK (start_year BETWEEN 2025 AND 2100),
  CONSTRAINT driver_team_stints_end_year_check CHECK (end_year IS NULL OR end_year BETWEEN 2025 AND 2100),
  CONSTRAINT driver_team_stints_year_order_check CHECK (end_year IS NULL OR end_year >= start_year),
  CONSTRAINT driver_team_stints_end_race_year_check CHECK (end_race_id IS NULL OR end_year IS NOT NULL)
);

GRANT SELECT ON public.driver_team_stints TO anon, authenticated;
GRANT ALL ON public.driver_team_stints TO service_role;
ALTER TABLE public.driver_team_stints ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read driver team stints" ON public.driver_team_stints
  FOR SELECT TO anon, authenticated USING (true);

CREATE INDEX driver_team_stints_driver_id_idx ON public.driver_team_stints (driver_id);
CREATE INDEX driver_team_stints_team_id_idx ON public.driver_team_stints (team_id);
CREATE INDEX driver_team_stints_start_race_id_idx ON public.driver_team_stints (start_race_id);
CREATE INDEX driver_team_stints_end_race_id_idx ON public.driver_team_stints (end_race_id);
CREATE UNIQUE INDEX driver_team_stints_one_current_per_driver_idx
  ON public.driver_team_stints (driver_id) WHERE end_year IS NULL;

CREATE TRIGGER driver_team_stints_touch_updated_at
  BEFORE UPDATE ON public.driver_team_stints
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

INSERT INTO public.driver_team_stints (driver_id, team_id, role, start_year, end_year)
SELECT
  d.id,
  t.id,
  CASE WHEN d.current_team_is_reserve THEN 'reserve' ELSE 'race' END,
  COALESCE(
    d.current_team_since,
    (SELECT (m[1])::integer
     FROM public.seasons AS season
     CROSS JOIN LATERAL regexp_match(season.name, '(20\\d{2})') AS m
     WHERE season.is_active
     ORDER BY season.sort_order DESC
     LIMIT 1),
    2026
  ),
  NULL
FROM public.drivers AS d
JOIN public.teams AS t ON t.slug = d.current_team_slug
WHERE d.current_team_slug IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.driver_team_stints AS s
    WHERE s.driver_id = d.id AND s.end_year IS NULL
  );

INSERT INTO public.driver_team_stints (driver_id, team_id, role, start_year, end_year)
SELECT
  d.id,
  t.id,
  CASE WHEN COALESCE((f.value->>'is_reserve')::boolean, false) THEN 'reserve' ELSE 'race' END,
  bounds.start_year,
  bounds.end_year
FROM public.drivers AS d
CROSS JOIN LATERAL jsonb_array_elements(COALESCE(d.former_teams, '[]'::jsonb)) AS f(value)
JOIN public.teams AS t ON t.slug = f.value->>'slug'
CROSS JOIN LATERAL (
  SELECT
    LEAST((f.value->>'from')::integer, (f.value->>'to')::integer) AS start_year,
    GREATEST((f.value->>'from')::integer, (f.value->>'to')::integer) AS end_year
) AS bounds
WHERE NOT EXISTS (
  SELECT 1 FROM public.driver_team_stints AS s
  WHERE s.driver_id = d.id
    AND s.team_id = t.id
    AND s.start_year = bounds.start_year
    AND s.end_year = bounds.end_year
);

INSERT INTO public.driver_team_stints (driver_id, team_id, role, start_year, end_year)
SELECT
  d.id,
  t.id,
  CASE WHEN d.current_team_slug = t.slug AND d.current_team_is_reserve THEN 'reserve' ELSE 'race' END,
  COALESCE(
    d.current_team_since,
    (SELECT (m[1])::integer
     FROM public.seasons AS season
     CROSS JOIN LATERAL regexp_match(season.name, '(20\\d{2})') AS m
     WHERE season.is_active
     ORDER BY season.sort_order DESC
     LIMIT 1),
    2026
  ),
  NULL
FROM public.teams AS t
CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE(t.current_driver_slugs, '[]'::jsonb)) AS team_driver(value)
JOIN public.drivers AS d ON d.slug = team_driver.value
WHERE NOT EXISTS (
  SELECT 1 FROM public.driver_team_stints AS s
  WHERE s.driver_id = d.id AND s.end_year IS NULL
);

INSERT INTO public.driver_team_stints (driver_id, team_id, role, start_year, end_year)
SELECT
  d.id,
  t.id,
  'race',
  bounds.start_year,
  bounds.end_year
FROM public.teams AS t
CROSS JOIN LATERAL jsonb_array_elements(COALESCE(t.former_lineups, '[]'::jsonb)) AS lineup(value)
CROSS JOIN LATERAL jsonb_array_elements_text(lineup.value->'driver_slugs') AS lineup_driver(value)
JOIN public.drivers AS d ON d.slug = lineup_driver.value
CROSS JOIN LATERAL (
  SELECT
    LEAST((lineup.value->>'from')::integer, (lineup.value->>'to')::integer) AS start_year,
    GREATEST((lineup.value->>'from')::integer, (lineup.value->>'to')::integer) AS end_year
) AS bounds
WHERE NOT EXISTS (
  SELECT 1 FROM public.driver_team_stints AS s
  WHERE s.driver_id = d.id
    AND s.team_id = t.id
    AND s.start_year = bounds.start_year
    AND s.end_year = bounds.end_year
);