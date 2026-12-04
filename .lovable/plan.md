# SOT TOK profile, opening, and sound reuse

## What will change

- Refresh the profile screens with an Instagram-style header, profile details and video grid while keeping current SOT ID, wallet, edit, follow, chat, and private-video controls.
- Replace the opening image with a polished animated SOT TOK logo; preserve the five-second opening and send successful sign-ups directly to the app.
- Connect “Use this sound” on public feed videos to video creation, mixing the selected video's audio with the creator's camera recording and carrying its sound credit into the post.
- Refresh the feed and profile lists after posting so a new video appears without waiting for the cache to expire.
- Keep the chosen privacy behavior: everyone can watch public videos; only the owner can access private videos. Verify existing access rules and address the reported storage finding without disabling public playback.

## Technical approach

- Reuse TanStack routes, existing Supabase tables/storage policies, the current camera recorder, and the existing design tokens; add no framework or replacement system.
- Pass the selected video through the create-page URL, fetch its published audio source, combine it with the camera stream for `MediaRecorder`, and persist the existing `sound_name` field.
- Revalidate the feed and own-video queries after a successful post, then verify the visible result and access policy behavior.