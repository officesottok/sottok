-- In-app announcements for existing users. Apply before enabling the admin UI.
-- Provision an authorized admin UUID in app_notice_admins from the Supabase
-- SQL editor; never grant clients write access to this table.
CREATE TABLE public.app_notice_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE public.app_notice_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_notice_admins FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.app_notice_admins TO service_role;

CREATE TABLE public.app_update_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 100),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 1000),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_update_announcements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_update_announcements FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.app_update_announcements TO service_role;

-- A client cannot choose recipients or impersonate an administrator.
-- One announcement is delivered to each existing profile, including the sender.
CREATE OR REPLACE FUNCTION public.broadcast_app_update(
  announcement_title text, announcement_body text
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  sender uuid := auth.uid();
  announcement uuid;
  delivered integer;
BEGIN
  IF sender IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.app_notice_admins a WHERE a.user_id = sender
  ) THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  IF announcement_title IS NULL OR announcement_body IS NULL
     OR char_length(btrim(announcement_title)) NOT BETWEEN 1 AND 100
     OR char_length(btrim(announcement_body)) NOT BETWEEN 1 AND 1000 THEN
    RAISE EXCEPTION 'Invalid announcement' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.app_update_announcements(title, body, created_by)
  VALUES (btrim(announcement_title), btrim(announcement_body), sender)
  RETURNING id INTO announcement;
  INSERT INTO public.notifications(user_id, actor_id, type, body)
  SELECT p.id, sender, 'app_update', btrim(announcement_title) || E'\n' || btrim(announcement_body)
  FROM public.profiles p;
  GET DIAGNOSTICS delivered = ROW_COUNT;
  RETURN delivered;
END;
$$;
REVOKE ALL ON FUNCTION public.broadcast_app_update(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.broadcast_app_update(text, text) TO authenticated;

-- Only an allowlisted administrator may see the announcement composer.
CREATE OR REPLACE FUNCTION public.can_broadcast_app_update()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_notice_admins WHERE user_id = auth.uid());
$$;
REVOKE ALL ON FUNCTION public.can_broadcast_app_update() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_broadcast_app_update() TO authenticated;
