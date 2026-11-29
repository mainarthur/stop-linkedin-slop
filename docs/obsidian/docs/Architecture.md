---
tags: [architecture, documentation]
created: 2026-11-28
updated: 2026-11-29
category: documentation
status: active
---
# Architecture Overview

**Stop LI Slop** is a cross-browser Manifest V3 extension targeting **Google Chrome** and **Mozilla Firefox** (Desktop & Android) using `document_start` CSS + a non-destructive skeleton-overlay content script, with **zero network interception**.

## Design Goals
1. **Zero network interception:** No `declarativeNetRequest` or Voyager API blocking (`storage` permission only + `https://*.linkedin.com/*` host access).
2. **Keep every non-feed LinkedIn feature working:** Top navigation, Search, Messaging, Jobs, Notifications, My Network, User/Company Profile pages, *"Start a post"* composer, `/games/`, and direct post links (`/feed/update/...`, `/posts/...`, `/feed/?highlightedUpdateUrn=...`).
3. **Non-destructive Skeleton-Overlay Gate:** In **Per-post gate** mode, posts and notifications are covered by an animated skeleton card + frosted scrim with **Show** and **+ Whitelist** controls (`Hide` when opened) on both desktop and mobile LinkedIn.

## Component Map

```text
src/
├── shared/
│   ├── browser-api.ts   # Unified Chrome/Firefox wrapper (storage + action badge + runtime lifecycle)
│   ├── routes.ts        # Route classifier ('home-feed' | 'notifications' | 'games' | 'other')
│   ├── settings.ts      # Normalized settings, defaults, 'whitelist-only' -> 'per-post' migration
│   └── whitelist.ts     # LinkedIn slug (/in, /company, /school, /mwlite/) & display-name matcher
├── content/
│   ├── content.css      # Zero-flash pre-paint shield, skeleton overlay, slim open bar, right-rail rules
│   ├── gate.ts          # Non-destructive Skeleton Overlay / Open Bar gate controller
│   ├── index.ts         # ContentEngine orchestrating routes, MutationObserver, and theme sync
│   ├── placeholder.ts   # Compact Full Block banner card
│   ├── right-rail.ts    # News, Puzzles, and Recommendations classifier & splitter
│   ├── selectors.ts     # Desktop + Mobile LinkedIn feed/notification selectors & metadata extractors
│   └── theme.ts         # Page-theme detector syncing [data-sls-page-theme]
├── background/
│   └── index.ts         # MV3 badge sync worker (BLK / GATE / OFF)
└── popup/
    ├── popup.html       # 3-way mode switch (Full Block / Per-post gate / Off), toggles & whitelist
    ├── popup.css        # LinkedIn Light/Dark design tokens following OS theme
    └── index.ts
```

## Related Decisions
- [[docs/decisions/ADR-001-dual-target-mv3-architecture|ADR-001: Dual-Target MV3 Architecture]]
- [[docs/decisions/ADR-006-skeleton-overlay-per-post-gate|ADR-006: Skeleton-Overlay Per-Post Gate]]
