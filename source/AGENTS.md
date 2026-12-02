# Mobile Prototype Agent Guide

## Prototype Instructions

In ChatGPT Work Mode, run `sites-preview start "$PWD"`, open `http://terminal.local:4173/` in the cloud browser, and verify the rendered app and its primary interactions. Keep that preview open and tell the user to inspect it in the cloud browser; do not present the local URL as a user-facing chat link. In Codex Desktop, run the local server yourself, open the preview in the in-app browser, and provide the clickable local URL. Do not deploy to Sites unless the user explicitly asks to share, publish, or deploy. Do not give the user server-start instructions when you can run it.

Before planning or implementing any mobile-app change, read this `AGENTS.md` in full. It is the source of truth for the template's runtime and component guidance.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

## Editing Boundary

- Build app-specific UI in `src/Prototype.tsx` and `src/prototype.css`.
- Treat `src/App.tsx`, `src/main.tsx`, `src/styles.css`, `src/mobile/`, `public/assets/iphone/`, `public/assets/android/`, `public/assets/status/`, `vite.config.ts`, `worker/index.js`, and `scripts/prepare-sites-build.mjs` as protected runtime files. Do not edit, replace, remove, or recreate them unless the user explicitly asks to change the mobile runtime itself. For an explicit runtime change, update the affected lock hashes only after verifying the new runtime behavior.
- Run `npm run check:runtime` before preview or handoff. If it fails, restore the protected runtime instead of weakening or bypassing the check.
- `npm run build` preserves the mobile runtime and prepares the static Cloudflare Worker output required by Sites. Before a Sites handoff, confirm `dist/client/index.html`, `dist/server/index.js`, `dist/.openai/hosting.json`, and source `.openai/hosting.json` exist, then run `npm run test:sites`. Do not replace this project with a Vinext starter.

## Runtime Contract

- Preserve the mobile device runtime unless the user's task explicitly asks otherwise. Do not replace it with a standalone page. Visual fidelity applies to app-owned content inside the device screen, not to template-owned device chrome.
- Keep `App` composed around `PhoneFrame` -> `KeyboardProvider`, with `StatusBar`, app content, `HomeIndicator`, and `KeyboardDock` mounted inside the phone frame. `StatusBar` and the iOS home indicator are overlaid device chrome. When the Android keyboard is closed, the app viewport reserves the protected navigation-bar region instead of painting behind it. When the Android keyboard is open, preserve the current full-screen keyboard layout: its asset includes the IME navigation strip and the separate black navigation bar is hidden. iOS screens continue to paint behind the home-indicator area and own their safe-area content padding.
- Preserve the `iPhone` / `Pixel 10` device picker and both calibrated device presets. The Pixel screen is `427 x 952`; its `32 x 32` camera circle and `public/assets/android/navigation-bar.svg` bottom navigation bar are protected device chrome, not app content.
- Preserve the device picker's intentionally lightweight Codex styling in the top-right corner: its trigger wrapper is borderless and transparent, its trigger sizes to content, and its right-aligned menu uses the compact 3px inset plus the specified hairline and elevation shadow layers. Keep the prototype root and default app screen white.
- Preserve `StatusBar` as live device chrome, including its platform-specific typography, source status-icon assets, and spacing. Pixel 10 uses Roboto, Android indicators, and 32px top, left, and right padding. iPhone uses its iOS indicators, system typography, and calibrated spacing. Do not hardcode screenshot times like `9:41` into the status bar, replace its real-time clock, or move status bar content into app markup unless the user explicitly asks for a fixed/mock device time.
- `PhoneFrame` owns the calibrated device frame, screen portal, device picker, camera cutout, and custom cursor. Keep device assets in `public/assets/iphone/` and `public/assets/android/`; if an asset fails to load, repair the asset path or restore the asset instead of removing the frame, keyboard, or image render.
- Use `MobileScroll` directly for simple single-screen prototypes. Use `FlowStack` for conventional multi-screen flows whose routes can own their fixed header and footer; when using it, define each route as a `FlowScreen`: `{ id, header?, headerHeight?, footer?, footerHeight?, render }`, and use `flow.push(screen)`, `flow.pop()`, and `flow.replace(screen)` from `FlowStack` render callbacks or `useFlow()` instead of introducing another router.
- Use `Carousel` for a carousel, horizontal rail, swipeable cards, image or media strip, horizontally scrollable cards, chip rail, or other horizontal collection.
- For a layered app shell—such as a persistent composer, independently presented sheet, pushed/peek sidebar, or app-wide transition—compose directly in `Prototype.tsx` rather than forcing it through `FlowStack`. Keep app-owned fixed chrome as sibling layers outside `MobileScroll`.
- When using `FlowScreen`, put route-owned fixed headers or footers in `FlowScreen.header` or `FlowScreen.footer`. Set `headerHeight` to the visible app-toolbar height; `FlowStack` adds the device's top safe-area/status-bar inset automatically. Do not include `StatusBar` or its height in the header. Set `footerHeight` to the full app-footer height. `FlowScreen.footer` is an overlay, not reserved layout space; screens using it must add their own bottom content padding such as `padding-bottom: calc(var(--flow-footer-height) + var(--mobile-safe-area-height) + 24px)` so final content can scroll above the footer while still painting behind it.
- Render only scrollable content inside `MobileScroll`; it is for content that should move with scroll and rubber-band overscroll. Keep app-owned headers, nav bars, tabs, composers, and overlays outside it. This keeps scroll physics, safe areas, keyboard insets, scrollbars, and drag click suppression active without letting content paint under fixed chrome.
- Buttons, links, cards, and images inside `MobileScroll` should still allow drag scrolling when the pointer moves beyond tap slop. Use `data-scroll-drag="ignore"` only for rare controls that must own the drag gesture themselves.
- Do not add `var(--keyboard-height)` to ordinary screen/content padding inside `MobileScroll`; the scroll viewport already shrinks above the simulated keyboard. For custom fixed composers, search bars, or toast chrome, use `useKeyboardInsets().bottomInset`. It is relative to the app viewport: Android returns `0` while the closed-keyboard viewport already reserves navigation, then returns the keyboard height while open; iOS continues to clear the home indicator while closed and ride directly above the keyboard while open. Do not pin custom bottom chrome to `bottom: 0` or only `keyboardHeight`.
- Use `KeyboardInput`, `KeyboardTextarea`, or `MobileTextField` for every text-entry control. A raw `input` or `textarea` disconnects focus, keyboard animation, safe-area insets, and attached surfaces.
- Use `BottomSheet` for phone-scoped sheets. Its props are `open`, `onOpenChange`, `title`, optional `description`, optional `snap`, and `children`; it renders through the phone screen portal and dismisses the keyboard before opening.

## Horizontal Carousels

- Use `Carousel` for horizontally draggable cards, images, media, chips, or other horizontal collections. Do not recreate these with `overflow-x`, custom pointer handlers, or a generic div.
- `Carousel` can be nested directly inside `MobileScroll`. It owns horizontal gestures and automatically yields vertical gestures to the parent.
- Never put `data-scroll-drag="ignore"` on or around a `Carousel`; doing so prevents vertical parent scrolling when a gesture begins inside it.
- Do not add CSS scroll snapping to `Carousel`; its runtime owns momentum and release motion.
- Use `data-scroll-drag="ignore"` only when a control must prevent parent scrolling in every drag direction.

See `src/mobile/COMPONENTS.md` for the full component and gesture contract.

## Keyboard Rule

The simulated keyboard is a separate top-layer component. Before presenting anything that behaves like iOS navigation or modal UI, dismiss it first.

Call `keyboard.hide()` before:

- pushing, popping, or replacing FlowStack routes
- opening bottom sheets, action sheets, dialogs, menus, or navigation sheets
- starting transitions where the destination should not inherit text-input focus

`FlowStack` already hides the keyboard for `push`, `pop`, and `replace`. `BottomSheet` already hides it before opening. If you add new modal/sheet/navigation primitives, follow the same rule.

When a composer, search surface, or other keyboard-attached component closes, call `keyboard.hide()` in the same event before changing that component's open state. Position attached surfaces from `useKeyboardInsets()` rather than a separate timer or visibility flag so both dismiss together.

When any text-entry control loses focus, dismiss the simulated keyboard. If the control is custom or does not use the runtime's keyboard-aware fields, handle its blur event and call `keyboard.hide()` explicitly. Keep the keyboard open only when focus is moving directly to another text-entry control that should share the same keyboard session.

## Interaction Rules

- Do not trigger buttons or inputs after a pointer has become a drag. Preserve the drag suppression behavior in `MobileScroll`.
- Do not allow native browser image/file dragging inside the phone frame. Preserve the phone-level `dragstart` suppression and non-draggable image styles so scroll drags that begin on images still scroll the prototype.
- Use `KeyboardInput`, `KeyboardTextarea`, or `MobileTextField` for text entry so the simulated keyboard and safe-area insets stay connected.
- Fixed phone chrome should not animate with pushed screens. Screen content can animate; the status bar, camera cutout, and preview chrome should stay put.
- Keep the keyboard below the home indicator/safe area layer in z-index, and above ordinary app UI while visible.
- Keep the home indicator as the topmost safe-area layer in the z-index above everything else in the prototype.

## Persona World home direction (2026-10-07)
- Home is now a character-led cozy room, not the preparation form. Default avatar is a beautiful adult woman, matching existing anime roommate art, plum/gold palette.
- Center the large player avatar; lower center primary action is 이야기 시작하기 leading to counterpart/context selection. Left opens saved expressions notebook. Right provides outfit, hair, makeup and room choices; combinations persist locally.
- Notebook should feel like a casual cloth-bound diary with ivory pages, plum cover, bookmark, and editable meanings. Preserve saved expressions and existing conversation/feedback flow.
- Generated appearance choices are finite preset combinations, not arbitrary generative editing. Be clear about this scope when describing capabilities.

## Relationship flow (2026-10-07, later revision)
- Story start opens six-character catalog. Free: Chloe (female college roommate), Sophie (female high-school best friend), Ethan (male boyfriend of one year). Locked: Luna, Julian, Oliver under paid content label 친밀도 쌓기.
- Free character tap opens profile, then 대화하러 가기 opens a separate ten-scene selector (seven free/three premium per person). Scene choice controls illustrated background and opening dialogue.
- Paid character/scenario opens paywall then checkout preview. Real billing has not been authorized for integration; no card entry/charge/unlock and no invented prices. Pricing is explicitly undecided.
- Preserve old sessions via legacy data and version new sessions; preserve notes and avatar styling keys.

## Character depiction preference (2026-10-07)
- User explicitly wants female character art to be welcoming to a broad audience and not sexualized. Apply to player avatar, every wardrobe combination, free/locked companions and legacy female assets.
- Use opaque everyday outfits with high/closed necklines and relaxed fit. Avoid cleavage, tight or shiny fabric outlining breasts, exaggerated chest/waist/hip proportions, short slit skirts or thigh emphasis.
- Preserve character identity, expressive face, cozy anime style and existing palettes. Visual focus should be on face, expression and personality. New art must follow this preference by default.

## v3 character & world integration (2026-10-15)
- Direction: cozy life game for meeting people in a foreign language; customization and exploration come before study-style screens. Social features later.
- Option data lives in `src/world/options-v3.json` (94 options), `maps-v3.json` (W01–W06, day/night), `mini-assets.json` (all sprites `missing`). The full handoff package (reference sheets, spec, starter code) is kept outside the public repo in the workspace `아트_자료/PersonaWorld_v3/`.
- v3 appearance saves only under `persona-world:appearance:v3` via `src/world/avatar-runtime.ts` (tests: `npm run test:avatar`). Never map `persona-world-look-v1` or v1/v2 package IDs into v3. Keep `persona-world-v1` and `persona-world-look-v1` untouched.
- No production sprite or background art exists yet. Never substitute shapes or another look for a missing part. Options without art stay selectable with a visible "그림 준비 중" label while the map keeps the last fully drawn look.
- Before mini art exists, map movement/collision may be developed with a dev marker clearly labeled 임시 표시; it is never presented as the avatar.
- Home keeps the current portrait and old wardrobe until v3 portrait art is ready. Option thumbnails may be cropped from reference sheets without labels or decorative text.
- Map rendering uses plain Canvas 2D with the avatar runtime; no Phaser/game library for now.

## v7 approved art & connected world (2026-10-17, supersedes v3 notes where they conflict)
- Approved art lives in `public/art/v7/` (WebP converted from the v7 handoff; originals stay outside the repo): 3 complete player looks (lavender / pink-cargo / white-denim, not layered), 6 NPC portraits, 6 spaces × day/night maps, 1 fixed-appearance default walk sheet. Old anime-style art stays only for legacy sessions/old look key.
- Home shows the selected complete look; the wardrobe offers only these 3 looks. Free per-part customization (94-option catalog) stays unimplemented until common-rig assets exist; never cut and stack catalog sheets.
- `src/world/world-data.ts` holds walk polygons, furniture blocks, foreground occluders, portals, spawns, NPC spots and perspective scale, all in 1536×1024 image pixels; day and night share geometry. Verify coordinates with `?worlddebug` (draws zones). `src/world/world-engine.ts` holds pure collision/portal/save logic (`npm run test:world`).
- World save: `persona-world:world:v1` {mapId, x, y, direction, timeOfDay, lookId}; invalid positions return to the map spawn. Keep `persona-world-v1` and `persona-world-look-v1` untouched.
- `looks[].mini` stays null until a matching mini sheet exists; the map then shows the default white-tee mini with a visible notice. Never report the default mini as matching a look.
- NPCs on the map are shown as portrait badges (no NPC minis yet). Talking from the map opens profile → scenes (place pre-selected if a free scene matches) → existing demo chat; leaving returns to the same map spot. Locked NPCs open the paywall preview only.

## v9 complete-character presets (2026-10-17, supersedes the v7 three-look picker and v8 layered parts)
- My character = {head (7 identities: face+eyes+nose+mouth+brows+hair), look (15 complete outfits incl. shoes), extra (none | necklace | bag, single slot)}. One complete full-body frame per selection from `public/persona-v9/manifest.json` (`sourceRect` per key, never split atlases into thirds, never cut/layer parts, uniform contain scaling only).
- Files: `public/persona-v9/` (handoff assets, manifest, catalog copied as-is) plus `thumbs/` (downscaled copies only: head cards from identity images, look cards from each head×look `_none` frame). `src/presets/presets.ts` (state/validation/save, `npm run test:presets`), `src/presets/CharacterFrame.tsx` (loading, latest-selection-wins, retry on error, no silent fallback).
- Saved only under `persona-world-presets-v9`; older look saves are never mapped to a head. 26 premium extras stay locked (disabled, not saved, no art, no price/payment).
- Home avatar and the customize panel read the same `presetSel` state. Atlases load only for the current head×look; cards use thumbnails.
- `scripts/export-github-static.py` copies `persona-v9/` as a folder (runtime-relative paths). The single-HTML export cannot embed these 190MB of atlases.
- The map mini is still the fixed default (white tee/jeans); the map notice states it differs from the selected preset. Per-preset minis are not made.

## v10 map mini (2026-10-18)
- The map avatar comes from `public/persona-mini-v10/` (15 outfit sheets + manifest, copied as-is). Everyone shares the same face/brown bob; only the outfit follows v9 `selection.look` (shoes included). The v9 head and extra are not shown on the map; their saved values stay untouched.
- Draw exactly one frame per tick from `manifest.looks[look].frames[direction][index].rect` (never quarter the PNG), feet on (x, y), uniform scale where `referenceHeight` maps to the map's perspective `miniHeight`. `src/world/mini-v10.ts` (`npm run test:mini`).
- Walk frames advance only when the feet actually move (fps from manifest, 6); idle or blocked shows `idleFrame` (1) of the last direction; reduced motion stays idle.
- Load the selected outfit first, then warm only its two neighbors. Sheet failure shows an error with retry; never substitute another outfit. Collision, portals, camera and NPC logic are unchanged.

## Chat expressions (2026-10-23, Chloe only)
- `src/expressions/`: six states (neutral, smile, laugh, thinking, concerned, disappointed). Each state = one complete upper-body image on the base portrait's canvas (`/art/expressions/<id>/<state>.png`, listed in `expressionArt`). Never composite face parts. A missing file or a different canvas size shows the base portrait.
- Chloe has all six states: `public/art/expressions/chloe/*.png` (PersonaWorld_Chloe_Expressions_v1, 1024×1536 transparent PNG, derived from the v7 portrait; silhouettes, face, hands and mug align within 1 px). PNGs are ~2.2 MB each.
- `ExpressivePortrait`: preloads the next image and fades it in over the current one (300 ms, two layers, no blank frame); late results are dropped; same image → no transition. Motions `nod` / `tilt` are tiny whole-image effects (Web Animations), once per reply cue, cleared on new chat/navigation, off with reduced motion.
- Pre-API demo: Chloe's suggested replies follow branches in `chloeDemo`, each reply stating its expression/motion. Free typing never infers emotion (neutral). Demo lines are not Chloe's fixed dialogue or prompt data. Other characters keep the static portrait and old demo replies.

## Sophie free chat (real AI test, 2026-10-23)
- Entry: map → living room → talk to Sophie → profile → 「거실에서 자유롭게 대화하기 · 실제 AI 시험」. The existing demo chat button stays.
- Browser (`src/freechat/`) calls only same-origin `POST /api/ai` (renamed from `/api/sophie-chat` on 2026-11-05 for the week-9 class rule; the old address no longer exists). Server core `server/sophie-chat-core.mjs` calls Gemini `generateContent` with the key in the `x-goog-api-key` header; structured output (speech_text, translation_ko, emotion, 3 suggested_replies, learning_card) is validated server-side and errors are reported, never replaced by fake replies.
- Local: `npm run dev:ai` (port 5185, `vite.ai.config.ts` = protected `vite.config.ts` + dev middleware). Keys in `source/.env.local` (git-ignored; see `.env.local.example`). Hosted: `api/ai.mjs` is generated by the export script (never edit it by hand); env vars in Vercel Production: `GEMINI_API_KEY`, `GEMINI_MODEL` (class model `gemini-3.5-flash-lite`; never swapped automatically), `SOPHIE_INVITE_CODE`, optional `SOPHIE_DAILY_LIMIT`. Hosted requires `SOPHIE_INVITE_CODE`.
- Rule: Gemini is the only outside service, called only from `server/sophie-chat-core.mjs` → `api/ai.mjs`.
- Logs (`[ai]`): success = status, model, sent tokens (promptTokenCount), received tokens (candidates + thoughts, checked against totalTokenCount); failure = status + short reason. Never the key, invite code or conversation text.
- Prompt flow rules: greet only on the opening turn, react to the player first, questions optional (tracked via `recent_replies_ending_with_question`), vary openings/sentence shapes. Input: max 500 chars (client and server), empty lines never reach Gemini.
- Gemini free tier only; no paid fallback. In-memory limits per session/instance are guards, not guarantees; the free-tier quota (429) is the real ceiling. Chat history lives in sessionStorage of the tab; no long-term memory.
- Sophie keeps her current portrait; emotion is data only (`data-emotion`), no Chloe art, no TTS.

## Room life actions (2026-10-23, bedroom only)
- No action buttons or menus. `src/world/room-actions.ts` (pure, `npm run test:room`): small standing spots (chair front, bed side, window gap, wardrobe door, shelf plants) + facing check; stop ~0.6 s (`ROOM_CONFIG.dwellMs`, override via localStorage `persona-world:room-config`) → action. Phases free → waiting → starting (≤90 px alignment, path checked) → active → ending. Movement input never gets overridden; it only ends an action. After any action the spot needs leaving (×1.3 radius) before it can repeat; starting a visit inside a spot also needs leaving first. One action at a time; overlapping spots → closest + most facing.
- Wardrobe → the existing customize panel (`closetPanel` in Prototype, same selection state) opened over the map on the 착장 tab with 되돌리고 닫기 / 적용. Home panel unchanged. Map actions pause while it is open.
- Window toggles (persisted `persona-world:room:v1`), light + breeze particles only. Plant: water stream/droplets/leaf sparkles; finished watering saves `lastWateredAt`, 5 min interval; watered → short leaf reaction. Cat: TEMPORARY canvas drawing labelled 임시, wanders on `catPath`, plays only if the player walked up to it.
- Pose art does not exist (sit/lie/water/play/touch, chair pulled out, open window, curtains, watering can, cat, toy). The mini keeps its standing idle frame (never rotated/squashed); a chip says "· 동작 그림 준비 전".

## Room action art v11 review (2026-10-24, DEV PREVIEW ONLY)
- PersonaWorld_RoomActions_v11 is a review draft (productionReady=false). Files are copied to git-ignored `public/dev-art/room-v11/` and excluded from export. Enabled only with `import.meta.env.DEV` + `?roomart=v11` (`src/world/room-art-v11.ts`, `npm run test:roomart`).
- Uses manifest rects + sheet-absolute anchors (frame-local = anchor − rect origin) at the v10 perspective scale; chair-free background + chair_in/out layer; window_open frames; v11 cat. Missing/failed art → normal v10 drawing.
- Bed hip point is not in the package; preview uses an estimate (705, 405). Review + art-fix list: workspace `아트_자료/RoomActions_v11_검토결과.md`. Do not ship v11 art until revised.

## English expression feedback (2026-11-10)
- Home → 영어 표현 연습, or /#practice. Existing world/avatar/demo conversations stay intact. This is one practice scene, not a completed story episode.
- Two Korean intentions for Sophie's radio-practice request. Learner types up to 500 characters; POST /api/ai mode=expression-feedback returns meaning, alignment, one coaching note and two alternative expressions. Server owns scene/intent strings, validates input/output, uses existing invite and rate limits. No score or story branching from language quality.
- Only selected suggestions enter the existing notebook. Learner input and feedback are transient; no new conversation persistence. Errors retain the input and are not replaced with fake analysis.
- Tests: npm run test:sophie; npx playwright test tests/expression-feedback.spec.ts (mock API only; live Gemini must be verified separately after deployment).

## Red Ivy episode expression feedback (2026-11-19)
- Choice submission advances the selected A/B branch immediately, without an AI request. Learner utterances remain in memory; end-of-episode feedback batches the available four EP1 utterances into one request. Optional pre-continue meaning checking remains available.
- Feedback distinguishes sentence naturalness from alignment with the chosen intention; action choices are coached as things the learner can say, phone choices as messages. Never infer pronunciation from transcripts or change story outcomes based on English quality.
- Already-natural sentences are labelled. Missing utterances after refresh are explicitly unevaluated; progress remains, no invented feedback. Saving originals/feedback or alternatives is explicit and uses the existing notebook.
- Browser regression: tests/expression-feedback.spec.ts includes EP1 A/B/A/B playthrough, one batch request, quota retry, cached revisit, selective notebook saving and refresh-without-input behavior. Mock responses only; live Gemini verification requires local server credentials or a configured deployment.

## Red Ivy six-character chat (2026-11-19)
- EP01 feedback → six-character picker → actual Gemini one-to-one text chat. All six are available as a test; this does not implement payments or change legacy locked map profiles.
- Server mode `red-ivy-chat` uses `RED_IVY_PERSONAS` in server/sophie-chat-core.mjs, separate from legacy share-house personas. Only EP01 is accepted, with all four valid A/B choice IDs. Browser progress is not proof of purchase or a secure entitlement.
- Context is reconstructed from the selected path: shared club dialogue and public/group posts; private corridor/messages only for Luna. Audience-only terrace lines, the unknown private message and future episodes are excluded. This is prompt-based canon protection, not a guarantee against model hallucinations.
- Chat is a non-canon side conversation after EP01. Role and style are behavioral rules, not repeated sample lines. No relationship punishment for grammar, no forced romance, no pronunciation scoring from text.
- Reuses FreeChat with keyed, memory-only Red Ivy sessions. Leaving or starting over clears this chat; only explicit notebook saves persist. Legacy Sophie keeps its existing tab session. Client sends last 16 turns; server also caps history at 6000 chars.
- Existing /api/ai, invite and limits remain. Invalid invite can be corrected inline. 35s browser timeout, 25s upstream timeout, output schema and no fake fallback. Feedback and chat use the same configured model.

## Character profiles route to real chat (2026-11-19)
- Map NPC → profile and character catalog → profile now use the six Red Ivy portraits and spoiler-light introductions in story-data.ts. Preserve people array order for saved legacy sessions. All six are open for the current AI test.
- The profile's primary button goes directly to FreeChat with selected character, current map and time; it no longer opens scripted scenes. #characters opens the catalog for direct verification.
- Valid completed EP01 progress supplies its choices. Otherwise entry=meet with empty choices starts a spoiler-free first meeting, with no invented shared history. The server allowlists places and entry modes; no arbitrary client-supplied persona or scene text.
- Legacy stored demo conversations remain readable. New profile entry uses actual Gemini; errors never fall back to scripted replies. Voice synthesis is not part of this change.

## Contextual chat portraits (2026-11-19)
- FreeChat maps validated reply emotion to existing complete Red Ivy portraits for all six characters, with preload, stale-load cancellation, a 300ms fade and reduced-motion support. No extra image/API generation, no face compositing. Failed images retain the last valid portrait. New sessions reset the pose.
- Hide the AI test badge and automatic Gemini introduction banner. Keep privacy/session information in a collapsed 대화 이용 안내; errors and participation-code controls remain usable.

## Episode feedback calibration (2026-11-24)
- Evaluate intention coverage, naturalness and scene/register independently, with evidence and one prioritized revision. Correct sentences need no forced criticism: teach optional nuance. No generic praise banner. Alternatives preserve all material intentions. No pronunciation or proficiency scores from text.

## Home lobby, notebook and picker restyle (2026-11-25, user-approved mockup A)
- Home = game lobby in my room. Palette: room art's ivory/wood; plum (#6e3566) only for the main action and selected states; gold only as a tiny accent. No glass panels, double borders, heavy shadows, sparkle wordmark or decorative English (`MY STYLE`, `PAGE 01`, `MY WORDS…`). No floating/zooming character; motion = short press feedback only.
- Layout: small Cormorant logo + labeled 「낮 | 밤」 switch on top; character ~41% height standing on the rug with a soft floor shadow; 「꾸미기」 is a right-edge side tab (not a round chip near the body); Red Ivy story panel (episode's first scene background, title, `N화 · title`, plum button — no tagline); bottom tabs 나의 방 · 스토리 · 월드 · 나의 메모장 (home only). Customizing hides the panel and tabs and lifts the preview above the 296–326px panel.
- Story panel state comes only from valid Red Ivy saves (`readProgress`, open episodes): none → 「이야기 시작」 (EP01 trailer → 1화); unfinished latest → 「이어서 플레이」 at the saved node; finished latest → next open episode 「다음 화 시작」; nothing further → 「회차 목록」. Legacy demo chat (`session`) is never shown as story progress; it resumes from the notebook's 「대화 마저 이어하기」. No progress %, affinity, currency, alerts or lock changes.
- Notebook uses the same palette: plain title (no tagline, no diary card, bookmark or flower icons), simple ivory cards, plum buttons; the edit sheet's save button is plum too.
- Character picker title: 「직접 대화할 인물을 골라보세요」 with no subtitle and no 「실제 AI 대화 · 시험」 label. Page titles wrap between Korean words.
- Known limit (until 2026-12-02): on real phones the protected PhoneFrame scaled the whole device to ~0.6–0.67, so 12px labels rendered ~7–8px. Superseded by "Phone fit mode" below.

## Home refinements (2026-11-26, supersedes preceding home size/control placement)
- User requests a larger player, room-matched Red Ivy panel and integrated customize control. Uniform avatar height is 51%, feet remain anchored; no art edits or composite changes.
- Customize is a horizontal pill below the top-right day/night group, not an isolated mid-screen edge tab. Story card uses warm cream/wood by day and warm brown by night. Existing copy, navigation and closet behavior remain unchanged.

## Episode 1 opening (2026-11-26)
- Opening EP01 from the catalog or home always shows the existing subtitled trailer, even with saved progress. Other episodes do not. Watching/skipping/closing the trailer does not reset story progress. Catalog entry continues to the intro; home resume continues its saved position after the trailer.

## Phone fit mode (2026-12-02, user-approved mobile runtime change)
- When the browser is at most `FIT_MAX_WIDTH` (600) CSS px wide, `MobileDeviceProvider` exposes `fit` and `PhoneFrame` renders the app unscaled at the browser's visible size: no bezel, device picker, camera cutout or preview cursor. Wider screens keep the scaled iPhone/Pixel preview, picker and simulated chrome unchanged.
- In fit mode the screen follows `visualViewport` (the phone's own keyboard shrinks it; pinch zoom does not), `geometry.screen` reports that size and `geometry.keyboard.height` is 0, so `StatusBar`, `HomeIndicator` and `KeyboardDock` are not rendered. Safe-area values stay as designed, so app spacing (e.g. the top band) is unchanged. A focused field is scrolled into view when the visible height changes.
- Landscape phones wider than 600px still get the preview. Tests: tests/mobile-runtime.spec.ts (wide preview + 360/390/412 fit).
