---
tags: [docs, adr, decisions, ui, gate]
created: 2026-11-29
updated: 2026-11-29
category: adr
status: Accepted
supersedes: "[[docs/decisions/ADR-005-strict-pure-css-user-stylesheet]]"
superseded_by: null
---
# ADR-006: Skeleton-Overlay Per-Post Gate with Zero Network Interception

- **Date:** 2026-11-29
- **Status:** Accepted (supersedes [[docs/decisions/ADR-005-strict-pure-css-user-stylesheet|ADR-005]])
- **Deciders:** User + Engineering

## Context & Problem Statement
In strict pure-CSS mode (`ADR-005`), hiding non-whitelisted feed posts via `display: none !important` leaves the feed blank when the whitelist is empty or when the initial feed batch contains no whitelisted authors, and provides no clickable `Show` / `Hide` / `+ Whitelist` controls on desktop or mobile LinkedIn (e.g., Firefox Nightly on Android). At the same time, we still want **zero** network interception (`declarativeNetRequest` remains removed).

## Decision & Rationale
Restore the `document_start` content script and `content.css` with **zero network blocking**, and redesign the collapsed gate UI as a **non-destructive Skeleton Overlay**:
1. **Zero network interception:** `manifest.json` requests only `storage` + `host_permissions` (`https://*.linkedin.com/*`), with no `declarativeNetRequest` rules.
2. **Skeleton Overlay (`state === 'collapsed'`):** Native post/notification content stays in place with `visibility: hidden; opacity: 0; pointer-events: none` while `.sls-gate-overlay` renders an animated skeleton card (`sls-skeleton`) covered by a frosted scrim (`sls-overlay-scrim` + `sls-overlay-card`) with `Show` and `+ Whitelist` buttons.
3. **Slim Top Bar (`state === 'open'`):** Clicking `Show` (or auto-opening via author whitelist) collapses the overlay into a compact `.sls-gate-bar` with `Hide` and `✓ Whitelisted`.
4. **Mobile LinkedIn compatibility:** Add mobile web feed/post selectors (`#feed-container`, `section[data-view-name="feed-container"]`, `article[data-urn^="urn:li:activity:"]`, `article.feed-card`, `/mwlite/` slug extraction) and compact responsive styling.

## Consequences
- **Positive:** Interactive `Show` / `Hide` / `+ Whitelist` controls return with a clean skeleton preview that avoids blank screens and works on both desktop and mobile LinkedIn, while preserving native DOM and zero network tampering.
- **Negative / Risks:** Requires a content script on `https://*.linkedin.com/*` instead of pure `USER` CSS; LinkedIn DOM selector updates remain centralized in `src/content/selectors.ts` and `src/content/content.css`.
