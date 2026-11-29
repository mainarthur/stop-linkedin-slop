---
tags: [adr, gate, dom]
created: 2026-11-28
updated: 2026-11-29
category: adr
status: Superseded
superseded_by: "[[docs/decisions/ADR-005-strict-pure-css-user-stylesheet]]"
---
# ADR-003: Non-Destructive Per-Post and Notification Gate

- **Status:** Superseded by [[docs/decisions/ADR-005-strict-pure-css-user-stylesheet|ADR-005]]
- **Date:** 2026-11-28

## Context
LinkedIn renders feed posts and notifications using both classic Ember components and modern React/SDUI (`div[data-view-name="feed-full-update"]`) inside virtualized containers. Detaching or reparenting LinkedIn's DOM nodes can break event listeners, media carousels, and scroll recycling.

## Decision
Gate cards non-destructively by stamping `data-sls-gated="collapsed" | "open"` on the card root, prepending a `.sls-gate-bar[data-sls-ui="true"]` header bar, and hiding `[data-sls-gated="collapsed"] > :not([data-sls-ui="true"])` via CSS. Use ancestor deduplication so quoted reposts inside an outer post are never double-gated, and detect `Promoted` strictly from actor metadata headers rather than post body text.

## Consequences
- Opening any post or notification reveals LinkedIn's untouched native DOM with fully working reactions, comments, and links.
- Virtualized re-renders preserve session open/hide state via `GateController` key sets.
- Unprocessed cards in gate mode use a CSS pre-paint shield until the `MutationObserver` attaches `.sls-gate-bar`.
