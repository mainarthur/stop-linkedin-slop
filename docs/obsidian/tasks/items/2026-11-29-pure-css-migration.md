---
status: Doing (In progress)
priority: "🔥 High Priority"
epic: "[[docs/Architecture|Architecture]]"
type: task
category: task
tags: [task]
created: 2026-11-29
updated: 2026-11-29
---
# Strict Pure-CSS Migration (ADR-005)

- **Prompt Summary:** Migrate **Stop LI Slop** to strict 100% pure CSS hiding so it never intercepts network traffic, scrapes DOM text, or injects page scripts/HTML into LinkedIn.
- **Changes Made:**
  - Created `src/shared/css-builder.ts` and restricted `src/shared/whitelist.ts` to CSS-safe canonical slugs.
  - Updated `src/shared/settings.ts`, `src/shared/routes.ts`, and `src/shared/browser-api.ts` (`scripting.insertCSS` / `removeCSS` with `origin: 'USER'`).
  - Rewrote `src/background/index.ts` to manage per-tab `USER` CSS on `tabs.onUpdated` and `storage.onChanged`.
  - Removed `declarativeNetRequest` and `content_scripts` from `src/manifest.base.json` and `scripts/build.mjs`.
  - Updated `src/popup/*`, unit tests, Playwright E2E tests, and recorded `ADR-005` superseding `ADR-002`–`ADR-004`.
- **Outcome / Verification:** Pending local cleanup (`rm -rf src/content rules tests/unit/theme.test.ts`) and `npm run verify`.
