-- 1. One-time poll reward claim tracking (server-only) + immutable poll votes
CREATE TABLE IF NOT EXISTS public.poll_reward_claims (
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, user_id)
);

GRANT ALL ON public.poll_reward_claims TO service_role;
REVOKE ALL ON public.poll_reward_claims FROM anon, authenticated;
ALTER TABLE public.poll_reward_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users delete own vote" ON public.poll_votes;
DROP POLICY IF EXISTS "users update own vote" ON public.poll_votes;
REVOKE UPDATE, DELETE ON public.poll_votes FROM authenticated;

-- 2. Protect server-managed profile fields (sv_reward_claimed, sv_user_id, sv_linked_at, club_tag_club_id)
REVOKE INSERT, UPDATE ON public.profiles FROM authenticated;
GRANT INSERT (id, display_name, avatar_url), UPDATE (display_name, avatar_url) ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.protect_profile_server_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'authenticated' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.sv_reward_claimed IS TRUE
         OR NEW.sv_user_id IS NOT NULL
         OR NEW.sv_linked_at IS NOT NULL
         OR NEW.club_tag_club_id IS NOT NULL THEN
        RAISE EXCEPTION 'Cannot set server-managed profile fields';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.sv_reward_claimed IS DISTINCT FROM OLD.sv_reward_claimed
         OR NEW.sv_user_id IS DISTINCT FROM OLD.sv_user_id
         OR NEW.sv_linked_at IS DISTINCT FROM OLD.sv_linked_at
         OR NEW.club_tag_club_id IS DISTINCT FROM OLD.club_tag_club_id THEN
        RAISE EXCEPTION 'Cannot modify server-managed profile fields';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_server_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_server_fields
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_server_fields();

CREATE UNIQUE INDEX IF NOT EXISTS card_packs_unique_sv_link_per_user
  ON public.card_packs (user_id)
  WHERE source = 'sv_link';

-- 3. Protect predictions.points from client modification and enforce deadline
REVOKE INSERT, UPDATE ON public.predictions FROM authenticated;
GRANT INSERT (session_id, user_id, top3), UPDATE (top3) ON public.predictions TO authenticated;

DROP POLICY IF EXISTS "own predictions insert" ON public.predictions;
CREATE POLICY "own predictions insert"
  ON public.predictions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND points = 0
    AND EXISTS (
      SELECT 1 FROM public.prediction_sessions s
      WHERE s.id = predictions.session_id
        AND s.status = 'upcoming'
        AND (s.closes_at IS NULL OR s.closes_at > now())
    )
  );

DROP POLICY IF EXISTS "own predictions update" ON public.predictions;
CREATE POLICY "own predictions update"
  ON public.predictions
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.prediction_sessions s
      WHERE s.id = predictions.session_id
        AND s.status = 'upcoming'
        AND (s.closes_at IS NULL OR s.closes_at > now())
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND points = 0
    AND EXISTS (
      SELECT 1 FROM public.prediction_sessions s
      WHERE s.id = predictions.session_id
        AND s.status = 'upcoming'
        AND (s.closes_at IS NULL OR s.closes_at > now())
    )
  );

CREATE OR REPLACE FUNCTION public.protect_prediction_points()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'authenticated' THEN
    IF TG_OP = 'INSERT' AND NEW.points <> 0 THEN
      RAISE EXCEPTION 'Cannot set prediction points';
    ELSIF TG_OP = 'UPDATE' AND NEW.points IS DISTINCT FROM OLD.points THEN
      RAISE EXCEPTION 'Cannot modify prediction points';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_prediction_points ON public.predictions;
CREATE TRIGGER trg_protect_prediction_points
  BEFORE INSERT OR UPDATE ON public.predictions
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_prediction_points();