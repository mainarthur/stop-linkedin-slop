---
tags: [docs, adr, decisions, css]
created: 2026-11-29
updated: 2026-11-29
category: adr
status: Superseded
supersedes: "[[docs/decisions/ADR-002-layered-feed-blocking-strategy]], [[docs/decisions/ADR-003-non-destructive-per-post-and-notification-gate]], [[docs/decisions/ADR-004-author-whitelist-in-per-post-gate]]"
superseded_by: "[[docs/decisions/ADR-006-skeleton-overlay-per-post-gate]]"
---
# ADR-005: Strict Pure-CSS User Stylesheets

- **Date:** 2026-11-29
- **Status:** Superseded by [[docs/decisions/ADR-006-skeleton-overlay-per-post-gate|ADR-006]] (previously superseded [[docs/decisions/ADR-002-layered-feed-blocking-strategy|ADR-002]], [[docs/decisions/ADR-003-non-destructive-per-post-and-notification-gate|ADR-003]], [[docs/decisions/ADR-004-author-whitelist-in-per-post-gate|ADR-004]])
- **Deciders:** User + Architecture Review

## Context & Problem Statement
Previously, the extension intercepted LinkedIn Voyager API requests via `declarativeNetRequest` (`ADR-002`), ran a `document_start` content script with a `MutationObserver` injecting gate bars and placeholder cards into LinkedIn's DOM (`ADR-003`), and scraped post actor metadata in JS for author whitelisting (`ADR-004`). To stay strictly compliant with platform Terms of Usage—eliminating network interception, DOM scraping, and injected page scripts—the user authorized Option B: **Strict 100% Pure CSS**.

## Decision & Rationale
Replace all content scripts and `declarativeNetRequest` rules with pure `USER`-origin stylesheets dynamically inserted and removed via `scripting.insertCSS` / `scripting.removeCSS` from the MV3 background service worker/event page (`tabs.onUpdated`, `tabs.onRemoved`, and `storage.onChanged`):
1. **Zero network interception** and **zero JS content scripts** executing in or mutating LinkedIn's DOM.
2. **Three pure-CSS modes:** `Full Block` (default), `Whitelist only` (`:not(:has(a[href*="/in/<slug>" i]))` using CSS-safe canonical LinkedIn slugs), and `Off`.
3. **Independent pure-CSS widget toggles:** LinkedIn News, `"Add to your feed"` & Sidebar Ads, and **Puzzles & Games** (decoupled from `#feed-news-module` via `:has()` while keeping `/games/` playable).

## Debated Contradictions & Trade-offs
| Dimension | Previous (`ADR-002`..`004`) | Pure CSS (`ADR-005`) | Trade-off |
| :--- | :--- | :--- | :--- |
| **Network Interception** | Blocked `voyagerFeedDashMainFeed` via DNR | None (`scripting` + `storage` only) | Feed JSON still loads in background, zero API tampering |
| **Page DOM Footprint** | Content script + `MutationObserver` + `.sls-gate-bar` | Zero JS on LinkedIn, zero injected HTML | Removes per-post clickable `Open` / `Hide` buttons |
| **Author Whitelist** | Slug + display name + 1-click post button | Canonical slug `:has(a[href*=...])` in popup | No display-name matching or DOM text scraping |

## Consequences
- **Positive:** Smallest possible ToS/privacy footprint (identical in mechanism to a browser user stylesheet), simpler codebase, fewer permissions (`storage` + `scripting` only).
- **Negative / Risks:** Per-post interactive `Open`/`Hide` bars and notifications gating are removed because pure CSS cannot maintain persistent per-card click state without DOM injection; LinkedIn selector changes require updating `src/shared/css-builder.ts`.

## Migration & Rollback Strategy
- `normalizeSettings` automatically maps legacy `mode: 'per-post'` to `'whitelist-only'` and drops legacy display-name whitelist entries.
- Removing `src/content/**`, `rules/`, and `tests/unit/theme.test.ts` completes cleanup; rolling back is a single `git revert` to commit `89279ec`.
