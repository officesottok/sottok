# SOT TOK redesign

## Direction
Create a polished, mobile-first short-video social app for creators in India. Keep the existing SOT TOK identity, Bengali-first copy, current authentication, Supabase data model, and working social features. The redesign must not replace real user data with demo data or weaken existing access rules.

## Visual system
- Dark ink background with layered charcoal surfaces.
- Electric indigo as the primary action color, warm flame-gold for highlights, and restrained coral for social feedback.
- Bengali-friendly Noto Sans Bengali typography with clear hierarchy and comfortable line-height.
- Rounded cards and sheets, subtle borders, restrained shadows, and consistent spacing.
- Responsive layouts: mobile-first at 360–430px, with a wider desktop shell rather than stretching mobile controls.

## Product surfaces
1. Splash and sign-in: branded SOT TOK mark, clear Bengali value proposition, accessible Google sign-in and existing account creation.
2. Home feed: immersive vertical video, Following/For You switch, clear creator identity, like/comment/share/save actions, captions and sound attribution.
3. Explore: search, trending categories, creator suggestions, and video discovery.
4. Create: camera/gallery selection, permission states, recording controls, preview, caption and upload progress.
5. Activity and inbox: readable notification filters, conversations, empty/loading/error states.
6. Profile: creator header, follow/edit actions, video grid, account details, and owner-only wallet.
7. Wallet and gifts: transparent coin balance and transaction history; never show a successful payment or reward until the backend confirms it.
8. Admin and safety: preserve existing moderation capabilities, reporting, blocking, verification and creator-level controls.

## Engineering and data safeguards
- Preserve existing route URLs, auth provider, Supabase integration, database schema, storage policies, and public/private video visibility rules.
- Keep private videos and uploads owner-only; public videos remain publicly viewable according to current policy.
- Do not expose service-role keys or secrets in client code. Keep environment values in deployment secrets.
- Use real backend data for production actions. Clearly label any preview-only sample content.
- Provide loading, empty, permission-denied, offline, and error states.
- Respect reduced-motion preferences, keyboard focus, accessible labels, and touch target sizes.
- Do not implement payments, ad serving, live streaming, or reward issuance as fake client-side success flows.

## Acceptance checks
- Existing sign-in and account creation still work.
- Existing users, profiles, videos, likes, comments, follows, notifications, and wallet data are preserved.
- Public/private video access remains unchanged.
- Feed, explore, create, activity, inbox, profile, and settings routes remain reachable.
- Camera permission denial and upload failures have clear recovery paths.
- Run lint and production build before merging; resolve regressions before release.
