# SOT TOK creator and profile flow

## Goal
Make posting a video feel like a complete social-video app flow: record or choose a clip, publish it, land on Home, and find the new post on the creator's profile. Keep SOT TOK branding and preserve existing chat, live, wallet, gifts, settings, and account features.

## Work
1. Restore the broken preview by repairing the current Feed page, then connect it to public videos with playable media, creator/profile links, and the existing like, comment, share, download, and gift actions.
2. Finish the publish handoff in the existing camera/gallery flow: keep recording and upload behavior, confirm success, refresh Home/profile data, and navigate to Home after a successful post.
3. Refine the signed-in profile into a familiar Instagram-style creator profile: avatar, handle, bio, location, counts, edit/share/settings, and a three-column video grid with the existing Videos/Liked/Private and wallet features retained.
4. Replace the placeholder public SOT ID page with a real creator profile, public videos, and follow/unfollow behavior, preserving existing `/id/{SOT ID}` links.
5. Keep the existing navigation and unrelated systems intact; add page-specific metadata where touched.

## Validation
- Confirm the project builds and the preview loads.
- Check the mobile Home, camera, own profile, and public profile pages and their main interactions.
- Exercise posting through the UI when a signed-in test session is available; otherwise clearly report that the authenticated upload could not be verified.

## Technical details
- Reuse the current TanStack routes, Supabase-backed client, and existing engagement/profile helpers; do not introduce Firebase or replace the established account system.
- No database migration is planned unless inspection proves the existing schema cannot support this flow.
