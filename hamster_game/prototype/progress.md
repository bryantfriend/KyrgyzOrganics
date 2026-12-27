Original prompt: Create a playable dummy-data prototype of Pocket Hamster (concept 3), with cream/sage colors from concept 2, and working Play, Rewards, Tasks, and Hamster tabs. No Firestore or deployment yet.

Latest spin/reaction pass:
- Constrained mobile card widths, reel grid tracks, image boxes, captions, and result height to prevent content-driven resizing. Spin start/end update controls in place rather than rebuilding the hamster scene. The play-screen mascot is static during spins.
- Added generated transparent small/pair/jackpot hamster sprites for 5/30/100 seeds. Reactions last 2500ms, then restore normal; another spin or navigation cancels the old reaction.
- Artwork is predecoded into retained local blob URLs, avoiding image downloads during reel cycles or reaction changes.
- qa/spin-stability.cjs measures geometry frame by frame, checks mascot node identity, payout-specific expressions, timed reset, and consecutive-spin cancellation. Gameplay and viewport regression checks pass in Chromium and WebKit.

- Standalone prototype under hamster_game/prototype; does not load production application code or Firebase.
- New generated mascot, existing bakery symbol art; DOM-based accessible game controls, local browser persistence.
- Planned checks: spin/reward math, daily gifts, tasks, redemption and coupon use, customization, reset, refresh persistence, desktop/mobile layouts.

- Implemented four tabs: playable three-reel game, four-item reward shop with demo coupon consumption, four verifiable tasks, and hamster naming/theme customization.
- Initial balance: 240 seeds and 20 spins. All seven daily gifts can be claimed consecutively for evaluation. Refill and reset controls are in My hamster.
- Reward tiers: three matching symbols = 100 seeds; pair = 30; other = 5. Each reel independently selects one of four equally likely symbols.
- Generated transparent mascot saved in prototype/assets/hamster.png. Existing zero-byte croissant and pastry-box files were discovered and avoided; working loaf and bakery-bag artwork used instead.
- Desktop uses a two-column mascot/game layout. Mobile puts the machine before the gift calendar, with the spin button above the bottom navigation at 390x844.
- Verification passed using the required web_game_playwright_client.js and qa/check.cjs. Verified all three payouts, spin locking/charging, duplicate gift/task protection, all tasks, coupon purchase/use, persistence, customization, refill, reset, zero balances, working assets, no browser errors, and 390px/320px layouts. Screenshots inspected for every mobile tab and desktop gameplay. See qa/report.json.
- Run `node serve.cjs` from this folder and open http://127.0.0.1:19824/prototype/. Server serves this prototype and sibling bakery assets only.
- No Firebase imports, external network dependencies, production game edits, or deployment. Await visual feedback before integration. Existing production symbols/reward art could be replaced by a consistent clay-art family in a final design pass.

- Phone feedback fix: removed the separate play hero panel and placed the hamster centered immediately above the reel cabinet. Compact play header and small-viewport-height sizing keep the entire spin button above bottom navigation, with daily gifts following the game. Verified Chromium and installed WebKit at 393x650, 390x600, 375x560, 320x568, 430x730, and desktop 1440x1000; inspected screenshots and reran full game-flow checks. Existing local progress is preserved.
