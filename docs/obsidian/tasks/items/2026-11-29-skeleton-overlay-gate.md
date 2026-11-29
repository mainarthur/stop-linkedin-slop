---
status: Done
priority: "🔥 High Priority"
epic: "[[docs/Architecture|Architecture]]"
type: task
category: task
tags: [task]
created: 2026-11-29
updated: 2026-11-29
---
# Restore Per-Post Gate with Skeleton Overlay & Mobile Support (ADR-006)

- **Prompt Summary:** Restore `Show` / `Hide` and `+ Whitelist` per-post buttons with a skeleton overlay look, zero network interception, mobile LinkedIn support, and publish `v1.1.0`.
- **Changes Made:**
  - Restored `content_scripts` (`content.js` + `content.css` at `document_start`) with `storage` permission only (zero `declarativeNetRequest`).
  - Redesigned collapsed gates in `src/content/gate.ts` and `src/content/content.css` as an animated `.sls-gate-overlay` skeleton card with frosted scrim and `Show` / `+ Whitelist` actions, collapsing to `.sls-gate-bar` (`Hide`) when opened.
  - Added mobile LinkedIn selectors (`#feed-container`, `article[data-urn^=...]`, `/mwlite/` slugs) and responsive popup styling.
  - Updated settings (`per-post` mode, migrating `whitelist-only` -> `per-post`), background badge sync (`BLK` / `GATE` / `OFF`), unit tests, and Playwright E2E tests.
  - Recorded `ADR-006` superseding `ADR-005` and bumped version to `1.1.0`.
- **Outcome / Verification:** Verified via `npm run verify` and `npm run package`; released as `v1.1.0`.
