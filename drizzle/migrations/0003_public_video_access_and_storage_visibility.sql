DROP POLICY IF EXISTS "videos_admin_delete" ON public.videos;
DROP POLICY IF EXISTS "videos_delete_own" ON public.videos;
DROP POLICY IF EXISTS "videos_admin_select" ON public.videos;
DROP POLICY IF EXISTS "videos_admin_update" ON public.videos;
DROP POLICY IF EXISTS "videos_update_own" ON public.videos;

CREATE POLICY videos_public_select_anon
ON public.videos FOR SELECT TO anon
USING (visibility = 'public' AND NOT is_deleted AND NOT admin_hidden);

CREATE POLICY videos_select_authenticated
ON public.videos FOR SELECT TO authenticated
USING (
  (visibility = 'public' AND NOT is_deleted AND NOT admin_hidden)
  OR ((SELECT auth.uid()) = user_id AND NOT is_deleted)
  OR (SELECT public.is_admin((SELECT auth.uid())))
);

CREATE POLICY videos_insert_own
ON public.videos FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY videos_update_own_or_admin
ON public.videos FOR UPDATE TO authenticated
USING (
  (SELECT auth.uid()) = user_id
  OR (SELECT public.is_admin((SELECT auth.uid())))
)
WITH CHECK (
  (SELECT auth.uid()) = user_id
  OR (SELECT public.is_admin((SELECT auth.uid())))
);

CREATE POLICY videos_delete_own_or_admin
ON public.videos FOR DELETE TO authenticated
USING (
  (SELECT auth.uid()) = user_id
  OR (SELECT public.is_admin((SELECT auth.uid())))
);

CREATE INDEX IF NOT EXISTS idx_videos_video_url ON public.videos (video_url);

DROP POLICY IF EXISTS videos_bucket_admin_read ON storage.objects;
DROP POLICY IF EXISTS videos_storage_read ON storage.objects;

CREATE POLICY videos_storage_read_public
ON storage.objects FOR SELECT TO anon
USING (
  bucket_id = 'videos'
  AND EXISTS (
    SELECT 1 FROM public.videos v
    WHERE v.video_url = name
      AND v.visibility = 'public'
      AND NOT v.is_deleted
      AND NOT v.admin_hidden
  )
);

CREATE POLICY videos_storage_read_authenticated
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'videos'
  AND (
    (SELECT public.is_admin((SELECT auth.uid())))
    OR EXISTS (
      SELECT 1 FROM public.videos v
      WHERE v.video_url = name
        AND NOT v.is_deleted
        AND (
          (v.visibility = 'public' AND NOT v.admin_hidden)
          OR v.user_id = (SELECT auth.uid())
        )
    )
  )
);