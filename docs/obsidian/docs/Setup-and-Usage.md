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
- `dist/firefox/` — Firefox Manifest V3 (`background.scripts` + `browser_specific_settings.gecko` `strict_min_version: "140.0"` and `gecko_android` `strict_min_version: "142.0"`)

## Packaging & GitHub Releases

Create distributable Chrome (`.zip`), Firefox (`.xpi`), and checksum (`SHA256SUMS.txt`) artifacts locally in `dist/release/`:

```bash
npm run build
npm run package
```

To publish a GitHub Release via `.github/workflows/release.yml`:
1. Run `npm run release -- <patch|minor|major|X.Y.Z>` (supports `--dry-run`, `--no-push`, and `--no-verify`) to bump `package.json`, `src/manifest.base.json`, and `package-lock.json`, run `npm run verify`, commit, tag `vX.Y.Z`, and push — or bump those files manually and push a matching tag (`git tag -a vX.Y.Z -m "Release vX.Y.Z" && git push origin vX.Y.Z`), or trigger **Release** via `workflow_dispatch`.
2. *(Optional)* Configure `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` repository secrets in GitHub Actions to also attach an unlisted Mozilla-signed `.xpi` (`stop-linkedin-slop-vX.Y.Z-firefox-signed.xpi`) for Firefox for Android Stable.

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
- **Full Block (default)**: Hides all `/feed/` posts via CSS while keeping *"Start a post"*, search, messaging, notifications, jobs, profiles, and direct post URLs working.
- **Per-post hiding**: Covers each feed post (and optionally notifications) with a non-destructive skeleton overlay featuring **Show** / **Hide** and **+ Whitelist** buttons; whitelisted authors/companies open automatically.
- **Off**: Pauses all blocking and removes overlays.
- **Right-rail & Puzzles toggles**: Independently hide **LinkedIn News**, **"Add to your feed" & Sidebar Ads**, and **Puzzles & Games** (direct `/games/` pages stay playable).

See [[docs/Architecture|Architecture Overview]] for implementation details.
