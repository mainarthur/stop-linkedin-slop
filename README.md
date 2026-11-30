# Stop LinkedIn Slop

[![CI](https://github.com/mainarthur/stop-linkedin-slop/actions/workflows/ci.yml/badge.svg)](https://github.com/mainarthur/stop-linkedin-slop/actions/workflows/ci.yml)
[![Release](https://github.com/mainarthur/stop-linkedin-slop/actions/workflows/release.yml/badge.svg)](https://github.com/mainarthur/stop-linkedin-slop/releases)

A cross-browser extension that blocks or hides the LinkedIn home feed, LinkedIn News, sidebar recommendations/ads, and Puzzles & Games — with **zero network interception**, non-destructive DOM preservation, and full **36-language i18n + RTL** support.

---

## Features

### Three Blocking Modes
- **Full Block (default):** Hides home feed posts at `document_start` via CSS and displays a compact **Feed blocked** banner inside the center column (with a quick switch to **Per-post hiding**).
- **Per-post hiding:** Covers each feed post (and optionally notifications) with a GPU-composited **Skeleton Overlay** (`sls-hide-overlay`) and a frosted action card featuring **Show** and **+ Whitelist** buttons. Clicking **Show** reveals LinkedIn's untouched native post beneath a slim top bar with a **Hide** toggle.
- **Off:** Pauses all blocking rules and cleanly removes all overlays and banners.
- **Focus Dashboard, Local Analytics & JSON Backup:** Shows both **Days without LinkedIn slop** and **Posts hidden** together in Full Block and Per-post hiding modes (stored locally, never sent anywhere), keeps **Author Whitelist** on the main view in Per-post hiding mode, and tucks toggles, language selector, and **Export / Import JSON** backup inside a collapsible **Settings & Backup** drawer.

### Author Whitelist (Per-post hiding)
- Whitelist authors, companies, or schools by **display name**, **canonical slug** (`in/<slug>`, `company/<slug>`, `school/<slug>`), or **desktop / `/mwlite/` mobile LinkedIn URL** — or tap **+ Whitelist** directly on any hidden card.
- **Ad Anti-Spoofing:** Promoted posts only match explicit canonical slugs (`in/...`, `company/...`, `school/...`) and never match by display name.

### Independent Distraction Toggles
- **Hide LinkedIn News:** Hides LinkedIn News / Trending Now modules on the home feed.
- **Hide "Add to your feed" & Sidebar Ads:** Hides right-rail follow recommendations and ad banners.
- **Hide Puzzles & Games:** Decoupled from LinkedIn News (even when nested inside `#feed-news-module`); direct `/games/` pages remain playable.
- **Hiding & Privacy:** Independently hide `/notifications/` cards in Per-post or Full Block mode, and optionally mask author names on collapsed overlays.

### LinkedIn Features Preserved
- Top navigation, Search, Messaging (including overlays), Jobs, My Network, Profile pages (including Activity/Posts), *"Start a post"* composer, `/games/`, and direct post links (`/feed/update/...`, `/posts/...`, `/feed/?highlightedUpdateUrn=...`).
- **Desktop & Mobile LinkedIn:** Supports classic Ember cards, modern React SDUI `[role="listitem"]` feeds, and mobile web containers (`#feed-container`, `article[data-urn^=...]`, `/mwlite/` paths).
- **Adaptive Light/Dark Themes & 36 Languages:** In-page UI follows LinkedIn's active page theme (`[data-sls-page-theme]`), the popup follows your OS theme, and all UI + LinkedIn DOM heuristics (`Promoted`, `Reposted`, `LinkedIn News`, etc.) support **36 languages** including **RTL** (`ar`, `he`, `fa`).

---

## Installation

### Prebuilt Release Artifacts
Download the latest release archives from **[GitHub Releases](https://github.com/mainarthur/stop-linkedin-slop/releases)**:
- `stop-linkedin-slop-v<version>-chrome.zip` — Chrome / Chromium MV3 bundle
- `stop-linkedin-slop-v<version>-firefox.xpi` — Unsigned Firefox MV3 bundle
- `stop-linkedin-slop-v<version>-firefox-signed.xpi` — Mozilla-signed unlisted Firefox MV3 bundle *(when AMO signing secrets are configured)*
- `SHA256SUMS.txt` — SHA-256 checksums for all archives

#### Desktop — Google Chrome / Chromium
1. Download and extract `stop-linkedin-slop-v<version>-chrome.zip`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder.

#### Desktop — Mozilla Firefox
- **Temporary add-on:** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…**, and select `stop-linkedin-slop-v<version>-firefox.xpi` (or `dist/firefox/manifest.json` after a local build).
- **Signed `.xpi`:** Open `stop-linkedin-slop-v<version>-firefox-signed.xpi` in Firefox or install via **Add-ons and themes (`about:addons`) → Install Add-on From File…**.

#### Android — Firefox (Nightly / Fennec / Stable)
1. Open **Settings → About Firefox** and tap the Firefox logo **5 times** to enable the hidden debug menu.
2. **Firefox Nightly / Fennec (unsigned `.xpi`):** Open `about:config`, set `xpinstall.signatures.required` to `false`, then go to **Settings → Install extension from file** and select `stop-linkedin-slop-v<version>-firefox.xpi`.
3. **Firefox for Android Stable (signed `.xpi`):** Select `stop-linkedin-slop-v<version>-firefox-signed.xpi` via **Settings → Install extension from file**.

#### Android — Chromium Browsers with Extension Support (Kiwi, Lemur, Quetta, Edge Canary)
1. Download `stop-linkedin-slop-v<version>-chrome.zip`.
2. Open the browser's **Extensions** manager and load from `.zip`.

### Build from Source
```bash
npm install
npm run build
```
This outputs unpacked MV3 directories to `dist/chrome/` and `dist/firefox/`.

---

## Development & Verification

### Prerequisites
- **Node.js 22+** and **npm**
- **Python 3** (for memdoc vault validation)
- **Google Chrome** (for Playwright Chromium extension E2E tests; override path via `CHROME_PATH`)
- **`zip`** (for `npm run package`)

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run build` | Bundle `background.js`, `content.js`, `popup.js`, localized `_locales/`, icons, and manifests into `dist/chrome` & `dist/firefox` |
| `npm run package` | Package `dist/chrome` (`.zip`) and `dist/firefox` (`.xpi`) into `dist/release/` with `SHA256SUMS.txt` |
| `npm run release -- <patch\|minor\|major\|X.Y.Z>` | Bump version in `package.json`, `manifest.base.json`, and `package-lock.json`, run `verify`, commit, tag, and push (supports `--dry-run`, `--no-push`, `--no-verify`) |
| `npm run typecheck` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npm test` | Run Vitest unit suite (`tests/unit/*.test.ts`) |
| `npm run lint:firefox` | Run Mozilla `web-ext lint` on `dist/firefox` |
| `npm run validate:vault` | Validate Obsidian memdoc vault links and frontmatter (`docs/obsidian`) |
| `npm run test:e2e` | Run Playwright Chromium extension E2E tests (`tests/e2e/extension.spec.ts`) |
| `npm run verify` | Run the full pipeline: `typecheck` → `build` → `test` → `lint:firefox` → `validate:vault` → `test:e2e` |

---

## Architecture & Project Structure

```text
.
├── .github/workflows/
│   ├── ci.yml                     # CI verification on push to main & pull requests
│   └── release.yml                # Tag/manual build, verify, package, optional AMO sign & GitHub Release
├── docs/obsidian/                 # Memdoc vault (Architecture, Setup, ADRs, Task board)
├── scripts/
│   ├── build.mjs                  # Dual-target esbuild + _locales/ + manifest generator
│   ├── generate-icons.mjs         # PNG icon generator (16, 32, 48, 128)
│   ├── package.mjs                # Chrome .zip, Firefox .xpi & SHA256SUMS.txt packager
│   ├── release.mjs                # Semver bump, verify, git commit/tag & push helper
│   └── validate-vault.py          # Deterministic Obsidian vault validator
├── src/
│   ├── manifest.base.json         # Shared MV3 base manifest
│   ├── background/
│   │   └── index.ts               # MV3 badge sync worker (BLK / HIDE / OFF)
│   ├── content/
│   │   ├── content.css            # Zero-flash pre-paint shield, GPU skeleton overlay & right-rail CSS
│   │   ├── overlay.ts             # Non-destructive Skeleton Overlay & Open Bar controller
│   │   ├── index.ts               # ContentEngine (route sync, filtered MutationObserver, theme & i18n)
│   │   ├── linkedin-dom-terms.ts  # 36-language LinkedIn DOM heuristics
│   │   ├── placeholder.ts         # Compact Full Block banner card
│   │   ├── right-rail.ts          # News, Puzzles & Recommendations classifier/splitter
│   │   ├── selectors.ts           # Desktop + Mobile LinkedIn selectors & metadata extractors
│   │   └── theme.ts               # Page theme detector syncing [data-sls-page-theme]
│   ├── popup/
│   │   ├── popup.html             # Popup markup (modes, privacy/distraction toggles, whitelist, language)
│   │   ├── popup.css              # LinkedIn Light/Dark tokens, mobile layout & RTL styling
│   │   └── index.ts               # PopupController with dynamic mode-based control disabling
│   └── shared/
│       ├── browser-api.ts         # Unified Chrome/Firefox storage, i18n, badge & lifecycle wrapper
│       ├── routes.ts              # Route classifier ('home-feed' | 'notifications' | 'games' | 'other')
│       ├── settings.ts            # Normalized settings, serialized saves & legacy mode migration
│       ├── whitelist.ts           # Slug (/in, /company, /school, /mwlite/) & display-name matcher
│       └── i18n/
│           ├── locales.ts         # 36-locale registry, alias resolver & RTL metadata
│           ├── content-messages.ts
│           ├── popup-messages.ts
│           └── manifest-messages.json
└── tests/
    ├── unit/                      # Vitest suites (background, content-engine, i18n, manifests, popup, right-rail, routes, selectors, settings, theme, whitelist)
    └── e2e/extension.spec.ts      # Playwright Chromium MV3 E2E suite
```

See [Architecture Overview](docs/obsidian/docs/Architecture.md) and [Technical Decisions Registry](docs/obsidian/docs/Decisions.md) for full design rationale and ADRs.

---

## Release Pipeline & Mozilla AMO Signing

1. **CI (`.github/workflows/ci.yml`):** Runs `npm ci`, checks Chrome version, and executes `npm run verify` on every push to `main` and every pull request.
2. **Release (`.github/workflows/release.yml`):** Run `npm run release -- <patch|minor|major|X.Y.Z>` (use `--dry-run` to preview or `--no-push` to keep local) to bump versions, verify, commit, tag `vX.Y.Z`, and push — or push a `v*` tag / trigger `workflow_dispatch` manually.
   - Validates that `package.json`, `src/manifest.base.json`, and the tag `vX.Y.Z` all share the exact same version.
   - Runs `npm run verify` and `npm run package`.
   - **Optional Automatic Firefox Signing:** If `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` (from [Mozilla Add-ons Developer Hub](https://addons.mozilla.org/developers/addon/api/key/)) are set as repository Actions secrets, the workflow runs `npx web-ext sign --channel=unlisted` and attaches `stop-linkedin-slop-v<version>-firefox-signed.xpi` alongside updated `SHA256SUMS.txt`.

---

## Supported Languages (36)

<details>
<summary>View all 36 supported locales (including RTL for Arabic, Hebrew, and Persian)</summary>

| Code | Language | Direction |
| :--- | :--- | :--- |
| `en` | English | LTR |
| `ar` | Arabic (العربية) | **RTL** |
| `bn` | Bengali (বাংলা) | LTR |
| `zh-CN` | Chinese Simplified (简体中文) | LTR |
| `zh-TW` | Chinese Traditional (繁體中文) | LTR |
| `cs` | Czech (Čeština) | LTR |
| `da` | Danish (Dansk) | LTR |
| `nl` | Dutch (Nederlands) | LTR |
| `fi` | Finnish (Suomi) | LTR |
| `fr` | French (Français) | LTR |
| `de` | German (Deutsch) | LTR |
| `el` | Greek (Ελληνικά) | LTR |
| `he` | Hebrew (עברית) | **RTL** |
| `hi` | Hindi (हिन्दी) | LTR |
| `hu` | Hungarian (Magyar) | LTR |
| `id` | Indonesian (Bahasa Indonesia) | LTR |
| `it` | Italian (Italiano) | LTR |
| `ja` | Japanese (日本語) | LTR |
| `ko` | Korean (한국어) | LTR |
| `ms` | Malay (Bahasa Melayu) | LTR |
| `mr` | Marathi (मराठी) | LTR |
| `no` | Norwegian (Norsk) | LTR |
| `fa` | Persian (فارسی) | **RTL** |
| `pl` | Polish (Polski) | LTR |
| `pt` | Portuguese (Português) | LTR |
| `pa` | Punjabi (ਪੰਜਾਬੀ) | LTR |
| `ro` | Romanian (Română) | LTR |
| `ru` | Russian (Русский) | LTR |
| `es` | Spanish (Español) | LTR |
| `sv` | Swedish (Svenska) | LTR |
| `tl` | Tagalog | LTR |
| `te` | Telugu (తెలుగు) | LTR |
| `th` | Thai (ไทย) | LTR |
| `tr` | Turkish (Türkçe) | LTR |
| `uk` | Ukrainian (Українська) | LTR |
| `vi` | Vietnamese (Tiếng Việt) | LTR |

</details>

---

## Permissions & Privacy

| Permission / Setting | Purpose |
| :--- | :--- |
| `storage` | Persist extension mode, toggles, language preference, and author whitelist in extension-private `storage.local` / `storage.sync` (zero writes to LinkedIn `window.localStorage`) |
| `https://*.linkedin.com/*` | Inject `content.css` and `content.js` on LinkedIn pages (`document_start`) |
| Network / Telemetry | **Zero `declarativeNetRequest` rules**, zero API interception, zero external requests (`data_collection_permissions.required: ["none"]`); local analytics counters never leave your browser |

---

## License

[MIT](LICENSE) © [Arthur Kh](https://dev.to/arthurkh)
