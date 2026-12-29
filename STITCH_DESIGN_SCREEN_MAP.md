# SOT TOK — Stitch design screen map

Source: stitch_sottok_design_system.zip. Each directory contains code.html and screen.png. This is an implementation checklist, not a claim of completed integration.

| Design directory | Existing app area |
|---|---|
| splash_intro_sot_tok | Welcome / splash |
| login_signup_sot_tok | /login |
| home_sot_tok | /feed |
| home_sot_tok_fully_interactive | /feed interactions |
| profile_sot_tok | /profile |
| discover_sot_tok | /explore |
| wallet_recharge_sot_tok | Wallet / recharge |
| sot_tok_plus_vip_sot_tok | VIP membership |
| messages_chat_sot_tok | /chat |
| group_rooms_sot_tok | Group rooms / live chat |
| camera_sot_tok | /create camera |
| camera_preview_sot_tok | /create preview |
| creator_center_analytics_sot_tok | Creator center / analytics |

## Integration acceptance
- Compare each screen with its supplied reference image and HTML.
- Preserve existing authentication, real data and access controls.
- Verify navigation and loading, empty and error states.
- Test camera permissions, upload and preview on mobile.
- Verify wallet transactions and membership with backend confirmation; do not simulate successful payments.
- Run the project build and test all routes before declaring completion.
