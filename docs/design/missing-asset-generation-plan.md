# Missing Pixel Asset Generation Plan

## Purpose, authority, and release order

This is the ImageGen-ready production plan for every remaining placeholder in the canonical [asset manifest](./asset-manifest.json), plus the completion record for accepted Phase A appearance assets. The manifest is authoritative for IDs, paths, dimensions, frames, anchors, status, and body-color derivative lookup; this plan supplies ordering and acceptance gates.

Appearance selection is part of the first-launch path (`Setup → appearance preview → confirm → Room`). Phase A refined static assets and modular integration are accepted at source/browser level: Setup, confirmation, idle Room, and Costume share the manifest-backed composite, active/result states retain whole-sprite presentations, and errors remain atomic silhouettes.

Manifest v2 retains **13** entries whose asset `status` is `placeholder`:

- Four Phase B room plates, five Phase C effect strips, and four Phase D drill icons remain file-producing placeholders.
- All 20 file-backed Phase A manifest assets are `delivered-prototype` candidates accepted by the static asset gate.
- `body.type-compact`, `costume.cap-none`, and `costume.handheld-none` are accepted intentional-no-render selections.
- `body.type-tall` is rejected deprecated legacy art: non-selectable, non-gating, excluded from lookup and QA, and normalized to compact when loading a legacy save.
- `pet.fallback-silhouette` remains the active loading/error/unknown-ID fallback. The old appearance coverage note is removed from runtime.

Phase A acceptance is backed by refined asset commit `33b14ae`, the [Refined Style v2 generation record](./asset-prompts/appearance-refined-style-v2.md), [QA evidence record](./asset-prompts/appearance-phase-a-qa.md), and [machine summary](../../src/assets/pixel/pet/previews/phase-a/phase-a-exhaustive-summary.json). The refined visual verdict is PASS 92 and the stable aggregate composite SHA-256 is `030447162d8df36b9c7fc7b4e4f5a7f8384b3a6fe3f8f7b41a6f8ab21c9328f7`. Commit `aecbc0b1d18d19bbd691da381ffddd229c988b77` implements the modular runtime handoff.

For remaining generated art, use built-in ImageGen and make **one built-in call per distinct sheet or standalone asset job**; never combine unrelated jobs in one call. Do not switch to the CLI/API path unless the user explicitly requests it or approves a true-native-transparency fallback after the built-in chroma-key workflow fails. Phase A generation is complete; A01–A11 below are retained as provenance and must not be rerun without a rejected-family remediation.

## Authoritative references

Every call must label each input's role:

1. [Pixel-game style sheet](./concepts/pixel-game-style-sheet-v1.png) — reference image for proportions, materials, UI grammar, and palette mood.
2. [Corrected room concept](./concepts/pixel-game-room-concept-v2.png) — reference image for the human character identity and clubhouse composition.
3. [Idle whole-character prototype](../../src/assets/pixel/character/poses/idle-front.png) plus the relevant accepted pose/expression/variant/action PNGs — identity and silhouette references, not edit targets or layer sources.
4. [Runtime 16px icon contact sheet](../../src/assets/pixel/ui/runtime-16/previews/runtime-icons-contact-sheet.png) — runtime line weight and pixel-density reference for effects/drill icons. The accepted 32px contact sheet is detail reference only.
5. `src/assets/pixel/materials/previews/*-3x3.png` — room repeat-frequency references.
6. [Design tokens](./tokens.md) and [frontend tokens](../../src/app/design-system.css) — exact 15-color UI/environment vocabulary, eight character-only refined shades, and semantic role mapping.
7. [Layer recipes](./layer-recipes.md) — mandatory 64×64 bounds, anchors, baseline, z-order, and compatibility contract.
8. [Asset integration guide](./asset-integration.md) — implemented modular idle rendering, retained whole-sprite activity/result presentations, and atomic silhouette fallback behavior.
9. [Refined Style v2 record](./asset-prompts/appearance-refined-style-v2.md) — current ImageGen sources, chroma processing, deterministic extraction, expanded character palette, preview evidence, and visual verdict.

The character identity lock is a clearly human, compact chibi baseball player with a large head, short torso, short limbs, peach skin, visible human ears, brown side-parted hair, humanoid hands/arms/legs, and navy shoes. Do not elongate the torso or legs, create a tall/slender body variant, or introduce a muzzle, paws, fur, body-mounted animal ears, mascot head, or blob silhouette. Animal themes are clothing only.

## Phase A — first-launch appearance (source/browser accepted)

### Manifest inventory and exact outputs

`appearanceSlots` declares nine variable families plus the fixed `bodyTypeId` schema field. `bodyTypeId` contains only `body.type-compact`; because there is one supported choice, the frontend may hide that control while still storing the fixed ID. Compact geometry is baked into both body presets, so the compact ID is one of three selectable intentional-no-render IDs and contributes no layer. The slots contain 19 selectable file-backed selections plus three intentional no-render selections. `pet.shadow.oval` is a shared composition file, bringing accepted Phase A to **20 file-backed manifest assets**.

| Family | Manifest IDs → exact runtime paths | Count |
|---|---|---:|
| Shared shadow | `pet.shadow.oval` → `src/assets/pixel/pet/shadow-oval.png` | 1 |
| `bodyPresetId` | `body.preset-rookie` → `src/assets/pixel/pet/body/preset-rookie.png`; `body.preset-veteran` → `src/assets/pixel/pet/body/preset-veteran.png` | 2 |
| `bodyTypeId` | `body.type-compact` → no file (`path: null`, accepted intentional-no-render default; compact geometry is baked into each body preset) | 1 fixed none |
| `colorId` | `color.sunset` → `src/assets/pixel/palettes/color-sunset.png`; `color.sky` → `src/assets/pixel/palettes/color-sky.png`; `color.field` → `src/assets/pixel/palettes/color-field.png` | 3 |
| `faceId` | `face.cheerful` → `src/assets/pixel/pet/face/cheerful.png`; `face.calm` → `src/assets/pixel/pet/face/calm.png` | 2 |
| `eyesId` | `eyes.round` → `src/assets/pixel/pet/eyes/round.png`; `eyes.keen` → `src/assets/pixel/pet/eyes/keen.png` | 2 |
| `lipsId` | `lips.smile` → `src/assets/pixel/pet/lips/smile.png`; `lips.neutral` → `src/assets/pixel/pet/lips/neutral.png` | 2 |
| `hairId` | `hair.short-side-part` → `src/assets/pixel/pet/hair/short-side-part.png`; `hair.curly-crop` → `src/assets/pixel/pet/hair/curly-crop.png`; `hair.ponytail` → `src/assets/pixel/pet/hair/ponytail.png` | 3 |
| `costumeSlots.jersey` | `costume.jersey-home` → `src/assets/pixel/pet/costume/jersey-home.png`; `costume.jersey-away` → `src/assets/pixel/pet/costume/jersey-away.png` | 2 |
| `costumeSlots.cap` | `costume.cap-navy` → `src/assets/pixel/pet/costume/cap-navy.png`; `costume.cap-none` → no file (`path: null`, intentional no-render) | 1 file + 1 none |
| `costumeSlots.handheld` | `costume.handheld-glove` → `src/assets/pixel/pet/costume/handheld-glove.png`; `costume.handheld-ball` → `src/assets/pixel/pet/costume/handheld-ball.png`; `costume.handheld-none` → no file (`path: null`, intentional no-render) | 2 files + 1 none |

Supporting assets are deliberately distinct from the selectable layers:

- Delivered body-color derivatives are resolved only through `bodyColorDerivativeLookup` in the manifest. The base indexed roles remain documented by `src/assets/pixel/pet/source/base/palette-contract.json`, while refined-character-v2 output is deterministically built by `src/assets/pixel/pet/source/refined/extract-refined-layers.swift`. Runtime must use the exact six-entry manifest map and never infer paths from IDs or filenames.
- Refined visual sources and runtime-layer provenance are recorded under `refinedStyleSources`. The 15-color UI/environment vocabulary is extended by eight character-only shades under `paletteVocabulary.characterAppearance`; these shades do not become general UI tokens.
- Deprecated save-compatibility ID: `body.type-tall` is not in `appearanceSlots`. Its committed path is retained, but it has no accepted visual promise and is not a production output. Runtime must normalize it to `body.type-compact` before lookup and persist compact on the next safe save.
- Delivered failure fallback: `pet.fallback-silhouette` → `src/assets/pixel/character/silhouettes/front-idle.png`. It is a whole character that does not preserve the selected appearance.
- Delivered whole-character prototypes: `character.silhouettes`, `character.poses`, `character.expressions`, `character.variants`, and `character.actions` under `src/assets/pixel/character/**`. They remain reference-quality prototypes/fallback presentation frames; expressions and variants must not be cropped or relabelled as modular layers, and actions are not animation cycles.
- Current modular loading/error/unsupported fallback: `pet.fallback-silhouette`, shown atomically with saved IDs retained in semantic text and a privacy-safe diagnostic ID.

### Dependency order and jobs

The completed dependency order below prevented later sheets from compensating for faulty base geometry. Reopen a dependent family only after its preceding family passes anchors, palette, and layer-purity checks again.

| Order | Job | Output and manifest coverage | Export contract |
|---:|---|---|---|
| 1 | A01 shared shadow | `pet.shadow.oval` | One built-in call; 40×8 RGBA; baseline anchor `(20,0)` |
| 2 | A02 compact body preset sheet | `body.preset-rookie`, `body.preset-veteran` | One built-in call; two 64×64 RGBA cells; baseline `(32,56)`; each preset owns the complete compact chibi body geometry |
| 3 | A03 compact-geometry checkpoint | `body.type-compact` | **No ImageGen call and no file**; verify both A02 presets satisfy the shared compact silhouette and that this persisted default bypasses asset lookup |
| 4 | A04 palette maps | `color.sunset`, `color.sky`, `color.field` | **No ImageGen call**; deterministic token-to-index export; three opaque 16×1 RGB palette-contract files |
| 5 | A05 face sheet | `face.cheerful`, `face.calm` | One built-in call; two 64×64 RGBA feature-only cells; `faceCenter (32,24)` |
| 6 | A06 eye sheet | `eyes.round`, `eyes.keen` | One built-in call; two 64×64 RGBA feature-only cells; `eyeLine (32,22)` |
| 7 | A07 lip sheet | `lips.smile`, `lips.neutral` | One built-in call; two 64×64 RGBA feature-only cells; `mouthLine (32,30)` |
| 8 | A08 hair sheet | all three `hair.*` IDs | One built-in call; three 64×64 RGBA hair-only cells; `hairTop (32,12)`; every style cap-compatible |
| 9 | A09 jersey sheet | both `costume.jersey-*` IDs | One built-in call; two 64×64 RGBA garment-only cells; `jerseyCollar (32,38)` |
| 10 | A10 cap | `costume.cap-navy` | One built-in call; one 64×64 RGBA accessory-only cell; `capCrown (32,10)` |
| 11 | A11 handheld sheet | `costume.handheld-glove`, `costume.handheld-ball` | One built-in call; two 64×64 RGBA accessory-only cells; `rightHand (45,43)` |

Shared contract for all 64×64 layers:

- Use the accepted draw order: shadow → exact manifest-mapped body preset/color derivative → face → eyes → lips → hair → jersey → optional cap → optional handheld → state effect. `bodyTypeId` is semantic no-render state, not a drawn layer.
- Use baseline `(32,56)` and the named family anchors above on an integer grid. A sheet cell is always placed into the exact native canvas; do not crop each result to its visible pixels.
- Keep the compact chibi silhouette invariant across both body presets and every layer. No layer may lengthen the torso, legs, arms, or total perceived body height. Do not use `body.type-tall` or its historical bytes as a generation reference.
- Preserve layer purity. A feature layer contains no head/body; hair contains no face or cap; a jersey contains no skin, hair, cap, handheld, shadow, or background; accessories contain only their declared object.
- Treat palette remapping as a deterministic build operation over indexed base pixels. Runtime loads one of the six manifest-mapped derivatives and never recolors the body. Generated RGB guesses must never enter the three palette files.
- Keep the atomic silhouette visible while a current composition loads or when any required layer is invalid/missing. A missing file must never produce a partially assembled player; the old appearance coverage note is no longer part of runtime.
- All three intentional no-render selections (`body.type-compact`, `costume.cap-none`, and `costume.handheld-none`) bypass lookup and render nothing for their slots; they must not trigger the fallback.

### Combination QA and visual sampling

The selectable Cartesian appearance space is:

`2 body presets × 1 fixed compact body type × 3 colors × 3 hair styles × 2 faces × 2 eyes × 2 lips × 2 jerseys × 2 caps × 3 handhelds = 1,728 combinations`.

Automated composition is exhaustive. The deterministic runner renders all 1,728 combinations at 64×64 and asserts: every manifest lookup resolves or is an intentional `none`; every row uses `body.type-compact`; output bounds and baseline are stable; transparent corners remain transparent; no pixels appear below y=56 unless explicitly allowed; palette is legal; no layer is silently omitted; and no composited output is empty. It also detects forbidden overlap, cap/hair violations, elongated-body drift, and edge cropping. Machine-readable failures are keyed by all ten selected IDs. A separate frontend compatibility test remains required to load `body.type-tall`, prove it normalizes to compact before lookup, and prove tall art is never requested.

Human visual review uses exactly 28 distinct rows; it must not claim review of all 1,728:

| Visual sample set | Count | Required coverage |
|---|---:|---|
| Deterministic pairwise set | 10 | The fixed-seed greedy fixture contains 40 designated cells and covers all 216 cross-family value pairs, including the fixed compact ID. |
| Compact geometry stress | 8 | Rookie/veteran × cap on/off × handheld present/none, always using compact; rotate colors, hair, features, and jerseys without duplicating a pairwise row. Reject any row whose torso or limbs visually elongate. |
| Accessory stress | 6 | Each hair with cap on and off; include glove, ball, and none across both jerseys, prioritizing ponytail/cap and right-hand intersections. |
| Context proof | 4 | Default and maximum-contrast selections in first-launch Setup preview and persisted Room, each at logical scale 1 and integer 2×. |

The checked-in pairwise fixture covers all 216/216 required value pairs across 40 designated cells in ten rows; coverage completes at cell 12 and the remaining cells are deterministic visual-review fillers. All 28 rows were accepted at native and integer scales. Future defects remain keyed by full combination ID and reopen only the responsible family/job.

### Phase A acceptance and manifest promotion

Phase A static asset and QA gates passed with the following evidence:

1. All 20 file-backed manifest assets exist at exact paths and passed their family validation; the six exact refined body-color derivatives also exist and are deterministic outputs of the refined extractor, using the base indexed-role contract plus the character-only shade extension.
2. All three intentional no-render selections remain `path: null`, `frames: 0`, and `format: none`; rejected tall art remains outside selectable and derivative lookups.
3. Refined-character-v2 automated QA passed 1,728/1,728 compositions with 1,728 unique hashes, zero asset/dimension/alpha/palette/y-bound failures, and aggregate SHA-256 `030447162d8df36b9c7fc7b4e4f5a7f8384b3a6fe3f8f7b41a6f8ab21c9328f7`.
4. Pairwise evidence covers 216/216 required value pairs; option-distinction checks report zero identical pairs in every variable family; separate visual review accepted all 28 rows and returned visual-verdict PASS 92.

Frontend rollout is accepted at source/browser level. Setup preview, review confirmation, persisted idle Room, and Costume use the manifest-resolved composite; legacy tall normalizes to compact; unknown IDs fail closed; loading or corrupt layers show the silhouette; active/result states use existing 96×96 whole sprites; and the old coverage note is removed. Exact 320×288 evidence records `scrollTop=87` at End, Costume controls at `y=182..248`, pinned actions at `y=260`, baseline `(160,152)`, and 31/31 tests. See [Appearance UI source/browser verification](../testing/appearance-ui-source-browser-verification.md).

This acceptance does not claim packaged Windows/macOS behavior, a screen-reader workflow, or a real corrupt/unsupported image decode failure. Those remain explicitly unverified.

## Remaining phases — room, effects, and drill icons

No later job is dropped. These 13 placeholder assets remain independent of the accepted Phase A static asset set and retain their existing acceptance requirements.

### Phase B — room plates

| Job | Manifest ID → exact runtime path | Native export |
|---|---|---:|
| B01 | `room.clubhouse-background` → `src/assets/pixel/room/clubhouse-background.png` | 312×158 opaque |
| B02 | `room.clubhouse-decor` → `src/assets/pixel/room/clubhouse-decor.png` | 312×158 RGBA |
| B03 | `room.clubhouse-furniture` → `src/assets/pixel/room/clubhouse-furniture.png` | 312×158 RGBA |
| B04 | `room.clubhouse-foreground` → `src/assets/pixel/room/clubhouse-foreground.png` | 312×158 RGBA |

Use one built-in call per plate. Reconstruct the exact 312×158 stage at logical canvas `(4,36)` in manifest z-bands without seams, duplicated objects, baked-in pet/UI, or occluded hit targets.

### Phase C — state and activity effects

| Job | Manifest ID → exact runtime path | Strip export |
|---|---|---|
| C01 | `effect.pet-idle` → `src/assets/pixel/effects/pet-idle.png` | 32×16; 2 × 16×16 frames |
| C02 | `effect.activity-training` → `src/assets/pixel/effects/activity-training.png` | 48×20; 2 × 24×20 frames |
| C03 | `effect.activity-play` → `src/assets/pixel/effects/activity-play.png` | 48×20; 2 × 24×20 frames |
| C04 | `effect.activity-rest` → `src/assets/pixel/effects/activity-rest.png` | 32×16; 2 × 16×16 frames |
| C05 | `effect.result-ready` → `src/assets/pixel/effects/result-ready.png` | 84×20; 3 × 28×20 frames |

Use one built-in call per strip. Require exact frame count, equal integer cells, no frame drift, a static first frame for `prefers-reduced-motion`, and no indefinite completion loop.

### Phase D — drill icons

| Job | Manifest IDs → exact runtime paths | Native export |
|---|---|---:|
| D01 | `drill.icon-bullpen-pitching` → `src/assets/pixel/drills/icon-bullpen-pitching.png`; `drill.icon-tee-batting` → `src/assets/pixel/drills/icon-tee-batting.png`; `drill.icon-fungo-drill` → `src/assets/pixel/drills/icon-fungo-drill.png`; `drill.icon-conditioning` → `src/assets/pixel/drills/icon-conditioning.png` | four 16×16 RGBA cells |

Use one built-in call for the closely related four-cell sheet. Export and review at native 16×16; do not rely on browser reduction from 32×32. Icons remain paired with accessible drill names.

## Prompt and transparency workflow

Shape each generated-art call with the `stylized-concept` prompt schema:

```text
Use case: stylized-concept
Asset type: Kbogochi production pixel-game <sheet/plate/icon>
Input images: Image 1 style reference; Image 2 corrected room/human identity reference; Image 3 relevant accepted runtime asset reference.
Primary request: <only one job's listed assets, exact cell order, pose/layer content, and frame count>
Style/medium: crisp late-1990s handheld pixel art; square pixel clusters; 1-pixel #20233B outline where the layer contract permits; hard two-step shading; no antialiasing, blur, gradient, or subpixel detail.
Color palette: only #20233B, #4A526D, #FFF6D5, #F4DFB3, #2F4C8A, #6EB6E9, #42A99C, #70B45A, #FFC95A, #F28B4B, #E96168, #8D6AAE, #B96E46, #754534, #18243D.
Composition: integer grid; equal cells; exact shared anchors; generous separation; no crop or overlap between cells.
Constraints: preserve the compact human chibi identity lock and layer purity; large head, short torso, and short limbs in every character output; never generate or reference a tall/slender/elongated body; no captions, labels, watermark, cast shadow, contact shadow, reflection, extra object, or unrequested frame.
```

For a transparent sheet or plate, require a perfectly flat chroma-key background. Default to `#FF00FF` because the runtime palette contains green; use `#00FF00` only when the subject contains no green/teal and magenta despill harms skin tones. The key must be uniform with no lighting, texture, floor, shadow, or key color in the subject.

After each built-in call:

1. Copy the selected output into a workspace staging directory; never leave a project-referenced asset only in the default generated-image location.
2. Run the installed helper, not a project-local substitute:

   ```sh
   python "${CODEX_HOME:-$HOME/.codex}/skills/.system/imagegen/scripts/remove_chroma_key.py" \
     --input <source.png> \
     --out <transparent.png> \
     --auto-key border \
     --soft-matte \
     --transparent-threshold 12 \
     --opaque-threshold 220 \
     --despill
   ```

3. Validate alpha and fringe; retry once with `--edge-contract 1` if needed. Do not silently switch to CLI `gpt-image-1.5`; true-native transparency requires explicit user approval and `OPENAI_API_KEY`.
4. Crop cells by a documented fixed grid, resize only by nearest-neighbor, and place each into its exact native canvas/anchor.

## Shared acceptance and commit gates

- Visible runtime pixels use only the 15 approved token colors, including `night` (`#18243D`), unless a reviewed exception is recorded.
- RGBA assets have transparent corners and no key-color fringe; assets declared opaque do not rely on alpha.
- Runtime code imports extracted files, never a source sheet. Placement and scaling stay integer with smoothing disabled.
- Test logical scale 1 and integer 2×/3×. Browser/development evidence must not be described as packaged Windows/macOS evidence.
- Icons and animation never replace accessible text or communicate state through color/motion alone.

Use one dedicated asset-family commit after each accepted job or tightly coupled sheet/extraction set. Include source, runtime files, prompt record, validation evidence, and manifest status change together. Use OMC trailers including `Constraint`, `Confidence`, `Scope-risk`, and any `Not-tested` packaged-platform gap. Do not mix frontend behavior changes with generation commits.

An asset moves from `placeholder` only when its exact path, format, dimensions, alpha, frame grid, anchors, palette, prompt/reference record, automated checks, and separate visual review all pass. Packaged-platform acceptance remains separate unless a checksummed platform artifact and platform-specific QA record exist.
