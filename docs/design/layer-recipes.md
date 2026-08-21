# Kbogochi Pets — Pet Layer Recipes

## Current delivery boundary

This file defines the target composable appearance system. The checked-in `src/assets/pixel/character/**` kit currently supplies complete 64×64 character poses, expressions, and costume variants plus complete 96×96 action poses. Those PNGs are suitable for a sprite-backed prototype, but they are **not** interchangeable body, face, eyes, lips, hair, jersey, cap, or handheld overlays. Do not crop or relabel them as modular layers.

Until the per-layer exports and animation cycles are delivered, render a whole-character prototype chosen through the mapping in `asset-integration.md`, retain the selected appearance IDs in semantic text/state, and use `character/poses/idle-front.png` as the bounded fallback. The composition contract below remains normative for future modular production assets.

## Composition contract

The canonical composite is `pet.composite.v1`, rendered in a **64 × 64** transparent local box with common baseline anchor `(32, 56)`. Room placement maps that baseline to logical canvas `(160, 152)`; setup preview uses the same box at an integer multiple only. Every selectable part listed here must retain the 64 × 64 box, baseline, transparent margins, and named anchors, so it may combine with every other permitted part without crop or drift.

The composition is drawn bottom-to-top:

| Order | Layer source | z band | Purpose | Combination rule |
|---:|---|---:|---|---|
| 1 | `pet.shadow.oval` | 30 | Grounding shadow | Always present; replaced only by a theme-safe shadow with identical baseline. |
| 2 | `bodyPresetId` | 40 | Head/body base silhouette | Exactly one required. Replaces only another body preset. |
| 3 | `bodyTypeId` | 41 | Body-type contour/accent | Exactly one required. May only overlay the selected base; it does not move anchors. |
| 4 | `colorId` | 42 | Palette remap/skin-uniform color treatment | Exactly one required. Applies only to palette-index pixels in body base/type, never as an opacity overlay. |
| 5 | `faceId` | 50 | Brows/nose/cheek expression | Exactly one required; shares `faceCenter` anchor. |
| 6 | `eyesId` | 51 | Eye shape/pupil | Exactly one required; shares `eyeLine` anchor. |
| 7 | `lipsId` | 52 | Mouth/lips | Exactly one required; shares `mouthLine` anchor. |
| 8 | `hairId` | 53 | Hair behind/over forehead | Exactly one required; uses `hairTop`/`hairFront` anchors. |
| 9 | `costumeSlots.jersey` | 60 | Jersey/top treatment | Exactly one required in prototype; replaces only jersey. |
| 10 | `costumeSlots.cap` | 61 | Cap/visor | Optional; combines with any hair using the cap-safe hair crop. |
| 11 | `costumeSlots.handheld` | 62 | Glove, ball, or none | Optional; `none` renders no asset and changes no stats. |
| 12 | state effect | 70 | Idle/active/completion-only visual | Non-persisted presentation selected by state; never obscures face or UI. |

## Required anchor map

| Anchor | Local `(x, y)` | Meaning |
|---|---:|---|
| `baseline` | `(32, 56)` | Shared feet/floor reference |
| `faceCenter` | `(32, 24)` | Face expression placement |
| `eyeLine` | `(32, 22)` | Eye pair centerline |
| `mouthLine` | `(32, 30)` | Lips/mouth baseline |
| `hairTop` | `(32, 12)` | Hair crown reference |
| `hairFront` | `(32, 17)` | Fringe/forehead reference |
| `jerseyCollar` | `(32, 38)` | Jersey overlay reference |
| `capCrown` | `(32, 10)` | Cap reference |
| `rightHand` | `(45, 43)` | Handheld reference |

No selectable sprite may contain opaque pixels below y=56 except a declared state effect; this protects the shadow and floor line. All sprite exports include a 1 px transparent safety margin unless the edge is intentionally outlined.

## Safe combinations and replacements

- Once delivered, body presets/types, colors, faces, eyes, lips, jerseys, and handheld choices must combine safely because their content is bounded to the shared anchors. The current whole-character prototype kit does not establish this compatibility.
- `hair.short-side-part` and `hair.curly-crop` are cap-safe. `hair.ponytail` remains cap-safe because the tail is drawn behind `costumeSlots.cap`; future tall hair must declare `capCompatible: false` and either offer a cap-safe alternate or hide the incompatible cap option with an explanation.
- `costumeSlots.cap = costume.cap-none` and `costumeSlots.handheld = costume.handheld-none` are stable persisted IDs that intentionally render no sprite. Do not substitute a random fallback.
- `bodyPresetId`, `bodyTypeId`, and `colorId` are separate required IDs, but color is a deterministic palette remap, not a second body sprite. Missing/unavailable color uses `color.sunset` as a visible documented fallback and reports the missing ID.
- A missing required body/feature asset renders `pet.fallback-silhouette` at the same 64 × 64 bounds and labels the missing category in adjacent semantic text. Never render a blank pet.
- Costume changes only layers 9–11. It preserves the active activity and never changes condition/ability presentation. When D-10 has an unacknowledged receipt, no appearance layer may be committed until acknowledgement succeeds.

## State-effect recipes

| Presentation state | Asset | Placement | Motion/fallback |
|---|---|---|---|
| Idle | `effect.pet-idle` | `(24, 10)` in pet box | Two-frame gentle sparkle; frame 0 in reduced motion. |
| Active training | `effect.activity-training` | `(12, 4)` in pet box | Two-frame baseball/whistle cue plus textual activity strip. |
| Active play | `effect.activity-play` | `(12, 4)` in pet box | Two-frame ball trail; not a dexterity target. |
| Active rest | `effect.activity-rest` | `(38, 6)` in pet box | Two-frame sleep mark; textual remaining time remains authoritative. |
| Result ready | `effect.result-ready` | `(18, 0)` in pet box | One-shot if motion allowed; result dialog and text carry state. |

## Frontend handoff

- Resolve IDs only through `docs/design/asset-manifest.json`; never infer source files from an ID or create a second manifest.
- Layer placement should use absolute positioning in the 64 × 64 composition box, integer values, and the manifest `anchor`/native dimensions. A layer does not resize itself to fit a component.
- Maintain DOM labels for selected appearance IDs and state even when an image is visible. Missing assets use the manifest fallback and a safe diagnostic ID.
- Cache/preload the current composite’s assets before a commit result is presented when feasible; loading does not block semantics. Until ready, show the bounded placeholder in the same composition box.
