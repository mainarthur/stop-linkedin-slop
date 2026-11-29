---
tags: [architecture, documentation]
created: 2026-11-28
updated: 2026-11-29
category: documentation
status: active
---
# Architecture Overview

**Stop LinkedIn Slop** is a cross-browser Manifest V3 extension targeting **Google Chrome** and **Mozilla Firefox** (Desktop & Android) using `document_start` CSS + a non-destructive skeleton-overlay content script, with **zero network interception**.

## Design Goals
1. **Zero network interception & zero page-origin storage footprint:** No `declarativeNetRequest` or Voyager API blocking (`storage` permission only + `https://*.linkedin.com/*` host access), and zero `window.localStorage` / page-origin storage writes (settings live in extension-private `storage.local` + best-effort `storage.sync`).
2. **Keep every non-feed LinkedIn feature working:** Top navigation, Search, Messaging, Jobs, Notifications, My Network, User/Company Profile pages, *"Start a post"* composer, `/games/`, and direct post links (`/feed/update/...`, `/posts/...`, `/feed/?highlightedUpdateUrn=...`).
3. **Non-destructive Skeleton-Overlay Hiding:** In **Per-post hiding** mode, posts and notifications are covered by a GPU-composited skeleton card + scrim with **Show** and **+ Whitelist** controls (`Hide` when opened) on both desktop and mobile LinkedIn.
4. **36-Language Internationalization & RTL Support:** Full localization across all 36 official LinkedIn languages (including RTL layout for Arabic, Hebrew, and Persian) via `_locales/`, split `content`/`popup` catalogs, and localized LinkedIn DOM term matching.

## Component Map

```text
src/
├── shared/
│   ├── i18n/
│   │   ├── locales.ts           # 36-locale registry, BCP-47/legacy alias resolver, RTL detection
│   │   ├── content-messages.ts  # In-page overlay/placeholder strings (36 languages)
│   │   ├── popup-messages.ts    # Popup UI strings (36 languages)
│   │   └── manifest-messages.json # Build-time WebExtension _locales/*/messages.json source
│   ├── browser-api.ts   # Unified Chrome/Firefox wrapper (local+sync storage, i18n, badge, runtime)
│   ├── routes.ts        # Route classifier ('home-feed' | 'notifications' | 'games' | 'other', desktop + /mwlite/)
│   ├── settings.ts      # Normalized settings, serialized saves, 'whitelist-only' -> 'per-post' migration
│   └── whitelist.ts     # LinkedIn slug (/in, /company, /school, /mwlite/) & display-name matcher
├── content/
│   ├── content.css      # Zero-flash pre-paint shield, GPU skeleton overlay, slim open bar, right-rail rules
│   ├── overlay.ts       # Non-destructive Skeleton Overlay / Open Bar hiding controller
│   ├── index.ts         # ContentEngine orchestrating routes, filtered MutationObserver, theme & locale sync
│   ├── linkedin-dom-terms.ts # Localized LinkedIn DOM heuristics across all 36 languages
│   ├── placeholder.ts   # Compact Full Block banner card
│   ├── right-rail.ts    # News, Puzzles, and Recommendations classifier & splitter
│   ├── selectors.ts     # Desktop + Mobile LinkedIn feed/notification selectors & metadata extractors
│   └── theme.ts         # Page-theme detector syncing [data-sls-page-theme]
├── background/
│   └── index.ts         # MV3 badge sync worker (BLK / HIDE / OFF)
└── popup/
    ├── popup.html       # 3-way mode switch, toggles, whitelist & 36-language selector
    ├── popup.css        # LinkedIn Light/Dark design tokens following OS theme + RTL support
    └── index.ts
```

## Related Decisions
- [[docs/decisions/ADR-001-dual-target-mv3-architecture|ADR-001: Dual-Target MV3 Architecture]]
- [[docs/decisions/ADR-006-skeleton-overlay-per-post-gate|ADR-006: Skeleton-Overlay Per-Post Gate]]
