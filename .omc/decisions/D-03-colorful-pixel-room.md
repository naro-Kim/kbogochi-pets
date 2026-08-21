# D-03 — Colorful Pixel Room Direction

- **Status:** APPROVED
- **Date recorded:** 2026-08-21
- **Decision owner:** Head Manager
- **Implementation owner:** UX & Pixel Designer
- **Consulted:** Frontend & Gameplay Engineer
- **Approver:** User / Product Owner
- **Source:** Deep-interview Rounds 12–14 user answers
- **Gates:** G1 visual-contract freeze, G3 personalization/room slice, and G6 visual QA

## Decision

The prototype's primary scene is a colorful, coherent pixel-art baseball-player-pet room. The pet is the readable focal point; room, furniture, customization layers, feedback effects, and UI must support attachment and baseball identity rather than mix the visual references literally. The room must visibly expose Train, Eat, Play, Rest, Costume, shared conditions, and ability-detail access.

The Designer owns one palette system, source grid, sprite dimensions, layer order, anchors, asset-production method, and a deliberately small animation budget. Those implementation details are reversible design choices and do not require another product decision unless they add cost, delay, licensed assets, or scope.

## Acceptance effect

The canonical asset inventory is `docs/design/asset-manifest.json`. QA evaluates the delivered colorful room, customization readability, state coverage, and crisp scaling against the Designer's versioned visual matrix.

