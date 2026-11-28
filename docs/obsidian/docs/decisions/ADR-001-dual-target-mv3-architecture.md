---
tags: [adr, architecture, build]
created: 2026-11-28
updated: 2026-11-28
category: adr
status: Accepted
---
# ADR-001: Dual-Target TypeScript + esbuild MV3 Architecture

- **Status:** Accepted
- **Date:** 2026-11-28

## Context
The extension must run natively in both Chrome (MV3 `background.service_worker`) and Firefox (MV3 `background.scripts` + `browser_specific_settings.gecko`) with instant `document_start` execution and minimal bundle overhead.

## Decision
Use strict TypeScript with a lightweight `esbuild` build script (`scripts/build.mjs`) and a shared `src/manifest.base.json` template to emit `dist/chrome/` and `dist/firefox/` without runtime UI frameworks. Use a thin `src/shared/browser-api.ts` shim supporting both `browser.*` and `chrome.*` with `storage.sync` falling back to `storage.local`.

## Consequences
- Sub-second builds and tiny `content.js` payload for instant `document_start` injection.
- Both `dist/chrome` and `dist/firefox` validate cleanly with zero manual manifest edits.
- Any future browser-specific API differences remain isolated inside `src/shared/browser-api.ts` and `scripts/build.mjs`.
