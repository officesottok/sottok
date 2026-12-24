# SOT TOK creator contests, rankings, and AI lip-sync rollout

## Homepage video ranking
- The home feed's first three entries are selected by descending public video view count and visibly labeled Top 1, Top 2, and Top 3.
- Ranking is a popularity sort, not a contest judging result. Add a separate contest leaderboard only after contest rules and judging metrics are agreed.
- Keep the existing public visibility and storage access policy intact.

## Upcoming creator contests
- Explore shows two promotional cards: Christmas Special (25 December 2026) and New Year 2027 (1 January 2027).
- Each card opens a registration dialog. Registration requires a signed-in account, full name, contact method, optional SOT ID, and category.
- Store submissions in `public.contest_registrations`; each authenticated user can read only their own registration. Anonymous access is revoked. Admin access must use a trusted server-side role, never a public client key.
- One registration per user per contest. Handle duplicate submissions and migration-not-applied errors clearly.
- Before publishing contest dates/prizes/rules, confirm prize details, eligibility, closing dates, moderation rules, and winner selection with the owner. Do not invent prizes or claim a registration is approved.

## AI lip-sync
- Keep existing record/gallery flow.
- Add a separate lip-sync path only after an available AI video model is confirmed to support the exact clip/audio inputs.
- Accept creator-owned clips and songs they have rights to use; require an explicit rights confirmation and display sound credit.
- Send AI Gateway requests from an authenticated server endpoint; keep API keys and temporary media private. Show queued, processing, failed, and completed states.
- Do not simulate a generated result or publish until the provider returns a real completed output.

## Contact and support
- Do not invent a phone number, email address, social handle, prize, or organizer identity. Add the owner's verified support contact when supplied.
