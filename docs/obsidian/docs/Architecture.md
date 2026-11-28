---
tags: [architecture, documentation]
created: 2026-11-28
updated: 2026-11-28
category: documentation
status: active
---
# Architecture Overview

**Stop LI Slop** is a cross-browser Manifest V3 extension targeting both **Google Chrome** and **Mozilla Firefox** from a single strict TypeScript codebase.

## Design Goals
1. **Zero flash of feed slop**: Styles and `html[data-sls-*]` attributes apply synchronously at `document_start` before first paint.
2. **Keep every non-feed LinkedIn feature working**: Top navigation, Search, Messaging, Jobs, My Network, User/Company Profile pages (including Activity/Posts), *"Start a post"* composer, and direct post links (`/feed/update/...`, `/posts/...`, `/feed/?highlightedUpdateUrn=...`).
3. **Resilient across classic Ember & modern React/SDUI DOMs**: Targets explicit post attributes (`[data-view-name="feed-full-update"]`, `.feed-shared-update-v2`, `.occludable-update`) as well as hashed-class React SDUI `[role="listitem"]` cards inside `[data-testid="mainFeed"]` / `[componentkey*="MainFeed"]` / `[role="feed"]`, with share-box exclusions, multi-post wrapper removal, and ancestor deduplication for nested reposts.
4. **Surgical network blocking**: Uses MV3 `declarativeNetRequest` static rules (`feed_block_rules`) targeting only home-feed endpoints (`voyagerFeedDashMainFeed`, `voyager/api/feed/updates*q=feed*`) in **Full Block** mode.

## Component Map

```text
src/
├── shared/
│   ├── browser-api.ts   # Unified Chrome/Firefox promise wrapper (sync + local storage fallback)
│   ├── routes.ts        # SPA route classifier ('home-feed' | 'notifications' | 'other')
│   ├── settings.ts      # Normalized settings, defaults, storage subscriptions
│   └── whitelist.ts     # Profile/company slug extraction, input parser, ad-safe matcher
├── content/
│   ├── content.css      # Zero-flash CSS rules + gate bar & calm placeholder styles
│   ├── selectors.ts     # Classic + SDUI selectors & metadata extraction
│   ├── right-rail.ts    # Individual classifier for News, Puzzles, Recommendations/Ads
│   ├── gate.ts          # Non-destructive Per-post & Notification GateController
│   ├── placeholder.ts   # Full Block calm card with quick switch to Per-post gate
│   └── index.ts         # document_start boot, SPA nav detection, MutationObserver
├── background/
│   └── index.ts         # DNR ruleset toggle & action badge sync
└── popup/
    ├── popup.html       # 3-way mode switch, toggles, and Author Whitelist manager
    ├── popup.css
    └── index.ts
```

## Related Decisions
- [[docs/decisions/ADR-001-dual-target-mv3-architecture|ADR-001: Dual-Target MV3 Architecture]]
- [[docs/decisions/ADR-002-layered-feed-blocking-strategy|ADR-002: Layered Feed Blocking Strategy]]
- [[docs/decisions/ADR-003-non-destructive-per-post-and-notification-gate|ADR-003: Non-Destructive Per-Post and Notification Gate]]
- [[docs/decisions/ADR-004-author-whitelist-in-per-post-gate|ADR-004: Author Whitelist in Per-Post Gate]]
