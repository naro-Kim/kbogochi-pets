# Kbogochi Pets — Pet Layer Recipes

## Current delivery boundary

This file defines the accepted refined-character-v2 front-idle composable appearance system. The 20 file-backed Phase A manifest assets, three intentional no-render selections, and six exact body-color derivatives passed static composition QA and are wired into Setup, review, idle Room, and Costume. The checked-in `src/assets/pixel/character/**` kit remains a separate collection of complete 64×64 character poses, expressions, and costume variants plus complete 96×96 action poses. Those whole-character PNGs are activity/result presentations and historical prototypes, not interchangeable modular layers; do not crop or relabel them.

The frontend renders modular idle appearance atomically and uses the bounded silhouette while loading or on any invalid/missing layer. Active training, play, rest, and result states continue to use 96×96 whole-character sprites. The old appearance coverage note is removed, and the integrated Setup/review/Room/Costume boundary is accepted at source/browser level.

## Composition contract

The canonical composite is `pet.composite.v1`, rendered in a **64 × 64** transparent local box with common baseline anchor `(32, 56)`. Room placement maps that baseline to logical canvas `(160, 152)`; setup preview uses the same box at an integer multiple only. Every file-backed selectable layer retains the 64 × 64 box, baseline, transparent margins, and named anchors so accepted compact combinations do not crop or drift.

`bodyPresetId` and `colorId` jointly resolve one precomputed body derivative through the manifest's exact `bodyColorDerivativeLookup`. This replaces separate body-base and runtime-remap draw operations. `bodyTypeId` remains persisted for schema compatibility but has only `body.type-compact`, an intentional no-render default whose geometry is already baked into both presets.

All visible refined character pixels use `pet-refined-v2`: the original 15 `clubhouse-v1` colors plus the eight character-only shades recorded in `asset-manifest.json`. Those extra skin, navy, cream, wood, and eye-highlight shades may not leak into general UI semantic tokens.

The composition is drawn bottom-to-top:

| Order | Layer source | z band | Purpose | Combination rule |
|---:|---|---:|---|---|
| 1 | `pet.shadow.oval` | 30 | Grounding shadow | Always present; replaced only by a theme-safe shadow with identical baseline. |
| 2 | exact `bodyPresetId` + `colorId` derivative | 40–42 | Compact head/body silhouette with deterministic color treatment | Exactly one manifest-mapped 64×64 derivative required; never infer its filename or recolor at runtime. |
| 3 | `bodyTypeId` | 41 semantic only | Persisted compact geometry contract | Must equal `body.type-compact`; draws no layer and performs no asset lookup. |
| 4 | `colorId` | 42 semantic lookup key | Selects the body derivative theme | Participates in the exact tuple lookup above; the 16×1 strip is validation/source data, not a rendered layer. |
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

- Accepted compact body derivatives, faces, eyes, lips, hair, jerseys, caps, and handheld choices passed all 1,728 static combinations, and option-distinction checks found zero identical pairs in every variable family. The separate whole-character prototype kit does not establish modular compatibility.
- `hair.short-side-part` and `hair.curly-crop` are cap-safe. `hair.ponytail` remains cap-safe because the tail is drawn behind `costumeSlots.cap`; future high-volume hair must declare `capCompatible: false` and either offer a cap-safe alternate or hide the incompatible cap option with an explanation.
- `costumeSlots.cap = costume.cap-none` and `costumeSlots.handheld = costume.handheld-none` are stable persisted IDs that intentionally render no sprite. Do not substitute a random fallback.
- `bodyPresetId`, `bodyTypeId`, and `colorId` remain separate required persisted IDs. Compact is fixed and fileless; the other two IDs resolve one of six paths declared by `bodyColorDerivativeLookup`. A missing tuple or derivative fails the complete composite; do not silently substitute sunset or synthesize a path.
- The sole recognized legacy body type is `body.type-tall`; normalize it to `body.type-compact` before lookup and persist compact on the next safe save. Tall art is rejected and never rendered. Any other unknown body type or appearance ID fails closed to the bounded fallback and a privacy-safe diagnostic ID; it is not coerced to compact or the first listed option.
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

- Resolve IDs only through `docs/design/asset-manifest.json`; never infer source files from an ID or create a second manifest. In particular, body rendering must use the exact `(bodyPresetId, colorId)` entry under `bodyColorDerivativeLookup`.
- Layer placement should use absolute positioning in the 64 × 64 composition box, integer values, and the manifest `anchor`/native dimensions. A layer does not resize itself to fit a component.
- Maintain DOM labels for selected appearance IDs and state even when an image is visible. Missing assets use the manifest fallback and a safe diagnostic ID.
- Key all load events by the complete appearance selection; stale events are ignored. Keep the layer stack hidden until every current layer loads, and show the bounded silhouette in the same box while loading or after failure.
- Commit `aecbc0b1d18d19bbd691da381ffddd229c988b77` implements this handoff for Setup, review, idle Room, and Costume; `b26bf0c586244800c4593a657af409b124510f4e` keeps all options reachable beside pinned actions at 320×288. Source/browser verification accepts the integration. Packaged platforms, screen-reader sessions, and real decoder failures remain separate unverified lanes.
