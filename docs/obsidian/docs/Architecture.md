---
tags: [architecture, documentation]
created: 2026-11-28
updated: 2026-11-29
category: documentation
status: active
---
# Architecture Overview

**Stop LI Slop** is a cross-browser Manifest V3 extension targeting both **Google Chrome** and **Mozilla Firefox** using **strict 100% pure CSS `USER` stylesheets** (`scripting.insertCSS` / `scripting.removeCSS`).

## Design Goals
1. **Zero page JS & zero network interception**: No `content_scripts`, no `MutationObserver`, no DOM scraping or injected HTML, and no `declarativeNetRequest` API interception.
2. **Keep every non-feed LinkedIn feature working**: Top navigation, Search, Messaging, Jobs, Notifications, My Network, User/Company Profile pages (including Activity/Posts), *"Start a post"* composer, `/games/`, and direct post links (`/feed/update/...`, `/posts/...`, `/feed/?highlightedUpdateUrn=...`).
3. **Pure-CSS Whitelist & Independent Right-Rail Toggles**: Uses standard CSS Selectors Level 4 (`:has()`, `:not()`) to allow canonical LinkedIn author/company slugs (`in/<slug>`, `company/<slug>`, `school/<slug>`) in **Whitelist only** mode and to decouple LinkedIn News from nested Puzzles & Games.

## Component Map

```text
src/
├── shared/
│   ├── browser-api.ts   # Unified Chrome/Firefox wrapper (storage + scripting.insertCSS/removeCSS + tabs)
│   ├── css-builder.ts   # Deterministic pure USER CSS generator per route and settings
│   ├── routes.ts        # Route classifier ('home-feed' | 'notifications' | 'games' | 'other')
│   ├── settings.ts      # Normalized settings, defaults, legacy 'per-post' -> 'whitelist-only' migration
│   └── whitelist.ts     # CSS-safe LinkedIn slug extractor & normalizer
├── background/
│   └── index.ts         # Reactive tabs.onUpdated + storage.onChanged USER CSS lifecycle & badge sync
└── popup/
    ├── popup.html       # 3-way mode switch (Full Block / Whitelist only / Off) & slug whitelist manager
    ├── popup.css        # LinkedIn Light/Dark design tokens following OS theme
    └── index.ts
```

## Related Decisions
- [[docs/decisions/ADR-001-dual-target-mv3-architecture|ADR-001: Dual-Target MV3 Architecture]]
- [[docs/decisions/ADR-005-strict-pure-css-user-stylesheet|ADR-005: Strict Pure-CSS User Stylesheets]]
