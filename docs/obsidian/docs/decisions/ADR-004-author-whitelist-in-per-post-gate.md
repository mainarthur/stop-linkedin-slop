---
tags: [adr, whitelist]
created: 2026-11-28
updated: 2026-11-29
category: adr
status: Superseded
superseded_by: "[[docs/decisions/ADR-005-strict-pure-css-user-stylesheet]]"
---
# ADR-004: Author Whitelist Scoped to Per-Post Gate

- **Status:** Superseded by [[docs/decisions/ADR-005-strict-pure-css-user-stylesheet|ADR-005]]
- **Date:** 2026-11-28

## Context
Users want an author whitelist to automatically reveal posts from specific people or companies without turning off feed protection for the rest of the feed, while keeping Full Block strictly 100% blocked.

## Decision
Apply the author whitelist strictly in **Per-post gate** mode (auto-opening matching feed posts and notifications while leaving all other items collapsed behind **Open**). Match entries by canonical profile/company slug (`in/<slug>`, `company/<slug>`, `school/<slug>`) or normalized case-insensitive display name, disallowing display-name matches on `Promoted` ads. Provide both popup management and 1-click `+ Whitelist` / `✓ Whitelisted` buttons on gated bars.

## Consequences
- Full Block stays predictable and network-blocked at 100%.
- Users can follow specific authors frictionlessly in Per-post gate mode, and still click **Hide** for a single session if desired.
- Sponsored posts cannot spoof a whitelisted author's display name.
