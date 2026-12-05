# SOT TOK AI lip-sync video creation

## What will change

- Add a focused creation flow where signed-in creators provide their own recorded clip and a song they are authorized to use, then explicitly request AI lip-sync generation.
- Use one supported Lovable AI Gateway video model, preview the completed result, and let the creator publish it with the song credit.
- Preserve existing recording, gallery, feed, profile, and posting paths; public posts remain viewable by everyone and private posts remain owner-only.
- Tighten video storage reads so public video objects remain playable while private and unpublished objects are owner-only.

## Technical approach

- Reuse the existing create page, auth, video table, storage bucket, and design tokens; do not replace the current camera recorder or posting flow.
- Keep AI Gateway calls server-side and authenticated, use its typed SDK and the supported video-model request contract, and only start generation from an explicit user action.
- Require a rights confirmation for uploaded songs, keep temporary inputs private, save the finished video through the existing video post path, and persist the credited sound name.
- Verify model/input compatibility before implementation, then check the create-to-preview-to-post path and public/private playback rules.