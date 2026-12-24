-- Private contest registrations. Contact details are visible only to the registering user and trusted service role.
CREATE TABLE IF NOT EXISTS public.contest_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contest_key TEXT NOT NULL,
  full_name TEXT NOT NULL,
  contact TEXT NOT NULL,
  sottok_id TEXT,
  category TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, contest_key)
);

ALTER TABLE public.contest_registrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.contest_registrations FROM anon;
GRANT SELECT, INSERT ON public.contest_registrations TO authenticated;
GRANT ALL ON public.contest_registrations TO service_role;

CREATE POLICY "contest_registrations_read_own"
  ON public.contest_registrations FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "contest_registrations_insert_own"
  ON public.contest_registrations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS contest_registrations_contest_key_idx
  ON public.contest_registrations (contest_key, created_at DESC);
