---
tags: [setup, usage, documentation]
created: 2026-11-28
updated: 2026-11-29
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
- `dist/firefox/` — Firefox Manifest V3 (`background.scripts` + `browser_specific_settings.gecko` `strict_min_version: "121.0"`)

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
- **Full Block (default)**: Hides all `/feed/` posts via pure CSS `USER` stylesheet while keeping *"Start a post"*, search, messaging, notifications, jobs, profiles, and direct post URLs working.
- **Whitelist only**: Hides every `/feed/` post except those matching a whitelisted canonical LinkedIn profile/company/school slug (`in/<slug>`, `company/<slug>`, `school/<slug>`).
- **Off**: Removes all injected stylesheets.
- **Right-rail & Puzzles toggles**: Independently hide **LinkedIn News**, **"Add to your feed" & Sidebar Ads**, and **Puzzles & Games** (direct `/games/` pages stay playable).

See [[docs/Architecture|Architecture Overview]] for implementation details.
