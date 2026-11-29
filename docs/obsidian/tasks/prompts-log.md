---
tags: [log, prompts]
created: 2026-11-28
updated: 2026-11-29
category: log
status: active
---
# Prompts & Execution Log

## 2026-11-28 — Initial Build, Interview Decisions, and Whitelist Design
- **Prompt Summary:** Build a cross-browser Firefox and Chrome MV3 extension that blocks the LinkedIn feed while keeping all other LinkedIn functions working, supporting Full Block (with DNR network blocking), Per-post & Notification gating behind an Open button, right-rail distraction toggles, and an Author Whitelist in Per-post gate mode.
- **Changes Made:** Scaffolded dual-target TypeScript + esbuild build (`dist/chrome`, `dist/firefox`), implemented `src/shared/*`, `src/content/*`, `src/background/*`, `src/popup/*`, `rules/feed-block-rules.json`, unit + E2E tests, and initialized `docs/obsidian/` memdoc vault.
- **Outcome / Verification:** Completed and verified via `npm run verify` (`tsc --noEmit`, `esbuild` dual-target Chrome/Firefox MV3 build, 22 Vitest tests across 7 files, `web-ext lint` with 0 errors/warnings, `validate-vault.py`, and Playwright Chromium extension E2E test).

## 2026-11-28 — Expand Per-Post Gate Selectors for React SDUI (`[role="listitem"]`) & Ember
- **Prompt Summary:** User reported Per-post gate was not hiding posts on live LinkedIn.
- **Changes Made:** Expanded `src/content/selectors.ts` and `src/content/content.css` to support modern React SDUI hashed-class posts (`[data-testid="mainFeed"] [role="listitem"]`, `[componentkey*="FeedType_MAIN_FEED"] [role="listitem"]`, `[role="feed"] [role="listitem"]`) plus Ember `.occludable-update` / `[data-finite-scroll-hotkey-item]`, added composer/wrapper exclusions and leaf `Promoted` detection, replaced `isOwnUiMutation` with a `isReconciling` guard + 1s fallback poll in `src/content/index.ts`, and added React SDUI unit & E2E tests.
- **Outcome / Verification:** Verified via `npm run verify`.

## 2026-11-28 — Compact Full Block Bar & LinkedIn-Matched Light/Dark Themes
- **Prompt Summary:** Slim down the Full Block banner so it fits LinkedIn's layout, match LinkedIn's design in light/dark themes, keep in-page UI synced to LinkedIn's page theme, and keep popup synced to the system theme.
- **Changes Made:** Added `src/content/theme.ts` (`detectPageTheme`, `syncPageTheme`), wired `themeObserver` in `src/content/index.ts`, redesigned `src/content/placeholder.ts` into a compact single-row card anchored inside the center column, replaced OS-theme media queries in `src/content/content.css` with LinkedIn-matched `[data-sls-page-theme="light"|"dark"]` tokens, and restyled `src/popup/popup.css` with LinkedIn light/dark surfaces, pill buttons, and Settings-style toggle switches following `@media (prefers-color-scheme: dark)`.
- **Outcome / Verification:** Verified via `npm run verify`.

## 2026-11-28 — Decouple Hide Puzzles & Games Separately from LinkedIn News
- **Prompt Summary:** Make "Hide Puzzles & Games" a separate independent option that works even when Puzzles is nested inside `#feed-news-module`.
- **Changes Made:** Updated `src/content/right-rail.ts` to split combined News + Puzzles cards into `news-and-puzzles`, `news`, and `puzzles` attributes and tag standalone puzzle widgets (`tagStandalonePuzzles`), updated `src/content/index.ts` and `src/content/content.css` so News and Puzzles hide independently while `/games/` routes stay playable, moved `#opt-hide-puzzles` to a dedicated **Puzzles & Games** section in `src/popup/popup.html`, and added unit + E2E tests for nested and independent toggling.
- **Outcome / Verification:** Verified via `npm run verify`.

## 2026-11-29 — Migrate to Strict 100% Pure CSS User Stylesheets (ADR-005)
- **Prompt Summary:** Make hiding 100% pure CSS to avoid breaking Terms of Usage (no DNR network blocking, no content scripts, no DOM scraping/injection).
- **Changes Made:** Executed `/adr-review`, created `ADR-005` superseding `ADR-002`–`ADR-004`, implemented `src/shared/css-builder.ts`, migrated `src/background/index.ts` to `scripting.insertCSS` / `removeCSS` (`origin: 'USER'`), updated `src/manifest.base.json` & `scripts/build.mjs` (`storage` + `scripting` only), updated popup to `Full Block / Whitelist only / Off` with CSS-safe slug validation, and rewrote unit + E2E tests.
- **Outcome / Verification:** Code, tests, and memdoc vault updated in `/home/master/stop-linkedin-slop`; awaiting local cleanup & `npm run verify`.

## 2026-11-29 — Restore Per-Post Gate with Skeleton Overlay & Mobile Support (ADR-006)
- **Prompt Summary:** Restore per-post `Show` / `Hide` and `+ Whitelist` buttons with a skeleton overlay look, zero network interception, mobile LinkedIn support, and publish `v1.1.0`.
- **Changes Made:** Restored `content_scripts` (`content.js` + `content.css` at `document_start`) with `storage` permission only, redesigned `src/content/gate.ts` and `src/content/content.css` with an animated skeleton overlay and frosted `Show` / `+ Whitelist` scrim, added mobile LinkedIn selectors and `/mwlite/` slug extraction, updated popup and settings (`per-post`), recorded `ADR-006`, and updated unit & Playwright E2E tests.
- **Outcome / Verification:** Verified via `npm run verify` and `npm run package`; published `v1.1.0`.
