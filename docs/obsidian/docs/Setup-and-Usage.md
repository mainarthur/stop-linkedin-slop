---
tags: [setup, usage, documentation]
created: 2026-11-28
updated: 2026-11-28
category: documentation
status: active
---
# Setup and Usage

## Build & Verify Commands

```bash
npm install
npm run typecheck
npm run build
npm test
npm run lint:firefox
npm run validate:vault
npm run test:e2e
```

Or run the entire verification pipeline in one command:

```bash
npm run verify
```

The build produces two self-contained MV3 packages:
- `dist/chrome/` — Chrome Manifest V3 (`background.service_worker`)
- `dist/firefox/` — Firefox Manifest V3 (`background.scripts` + `browser_specific_settings.gecko`)

## Loading Unpacked Locally

### Google Chrome / Chromium
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select `dist/chrome`

### Mozilla Firefox
1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on…**
3. Select `dist/firefox/manifest.json`

## Modes & Controls
- **Full Block (default)**: Hides the `/feed/` stream immediately, displays a calm placeholder card below *Start a post*, hides right-rail distractions, and blocks `voyagerFeedDashMainFeed` requests.
- **Per-post gate**: Collapses individual posts on `/feed/` and cards on `/notifications/` behind an **Open** button. Supports an **Author Whitelist** (via popup or 1-click `+ Whitelist` button on posts) and a toggle to hide author names on collapsed bars.
- **Off**: Pauses all DOM hiding, gating, and network blocking.

See [[docs/Architecture|Architecture Overview]] for implementation details.
