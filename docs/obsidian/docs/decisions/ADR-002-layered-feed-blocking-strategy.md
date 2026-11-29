---
tags: [adr, blocking, network]
created: 2026-11-28
updated: 2026-11-29
category: adr
status: Superseded
superseded_by: "[[docs/decisions/ADR-005-strict-pure-css-user-stylesheet]]"
---
# ADR-002: Layered Zero-Flash CSS + Surgical DNR Blocking

- **Status:** Superseded by [[docs/decisions/ADR-005-strict-pure-css-user-stylesheet|ADR-005]]
- **Date:** 2026-11-28

## Context
CSS-only hiding allows LinkedIn to continue fetching algorithmic feed payloads in Full Block mode, while overly broad network blocking breaks direct post URLs (`/feed/update/...`, `/feed/?highlightedUpdateUrn=...`), profile/company posts, messaging, and notifications.

## Decision
Combine synchronous `document_start` `html[data-sls-*]` CSS rules with a static MV3 `declarativeNetRequest` ruleset (`feed_block_rules`) targeting only `voyagerFeedDashMainFeed` and `voyager/api/feed/updates*q=feed*` on `linkedin.com`. The ruleset defaults to enabled for Full Block and is toggled cleanly via `updateEnabledRulesets()` when switching to Per-post gate or Off. Route classification treats `highlightedUpdateUrn` and `updateEntityUrn` query parameters as `'other'`.

## Consequences
- Zero feed flash on load and zero wasted feed bandwidth in Full Block mode.
- Direct post links, profile/company Activity tabs, search, jobs, notifications, and messaging remain untouched.
- If LinkedIn renames `voyagerFeedDashMainFeed`, only `rules/feed-block-rules.json` needs updating while CSS/DOM blocking continues protecting the page.
