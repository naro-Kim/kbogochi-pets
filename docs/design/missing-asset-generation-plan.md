# Missing Pixel Asset Generation Plan

## Purpose, authority, and release order

This is the ImageGen-ready production plan for every placeholder in the canonical [asset manifest](./asset-manifest.json). It does not authorize generation, claim that a draft exists, or promote generated art to runtime status. The manifest is authoritative for IDs, paths, dimensions, frames, anchors, and status; this plan supplies ordering and acceptance gates.

Appearance selection is part of the first-launch path (`Setup → appearance preview → confirm → Room`). Therefore **Phase A composable appearance is release-gating**. The preview must represent the complete saved selection during setup and after persistence in the Room before room plates, effects, or drill icons can displace that work.

Manifest v2 retains 36 entries whose asset `status` is `placeholder`:

- 33 are release-gating file entries: 20 Phase A appearance/composition files, four Phase B room plates, five Phase C effect strips, and four Phase D drill icons.
- Two are placeholder intentional no-render selections (`costume.cap-none` and `costume.handheld-none`) and never produce files.
- One is the deprecated, non-selectable legacy ID `body.type-tall`. Its historical committed bytes remain in the repository for compatibility, but it is excluded from generation, file gates, QA matrices, and runtime rendering. A loaded save using it normalizes to `body.type-compact`.
- `body.type-compact` is the accepted intentional-no-render default outside that placeholder count. Compact geometry is baked into each body preset; resolving this ID never requests an overlay file.
- `pet.fallback-silhouette` is already delivered and is not part of the 36 placeholders.

Phase A remains **failed in independent review**, and base remediation is active. Existing generated files are candidates only: this revision does not promote any manifest status or relax any acceptance gate. The user direction is authoritative: no elongated body proportions. Every accepted base, layer, pose, action, preview, and room composite must retain the compact human chibi silhouette.

Use built-in ImageGen for generated art. Make **one built-in call per distinct sheet or standalone asset job**; never combine unrelated jobs in one call. The A03 compact-geometry checkpoint and A04 palette-remap export make no ImageGen calls. Do not switch to the CLI/API path unless the user explicitly requests it or approves a true-native-transparency fallback after the built-in chroma-key workflow fails.

## Authoritative references

Every call must label each input's role:

1. [Pixel-game style sheet](./concepts/pixel-game-style-sheet-v1.png) — reference image for proportions, materials, UI grammar, and palette mood.
2. [Corrected room concept](./concepts/pixel-game-room-concept-v2.png) — reference image for the human character identity and clubhouse composition.
3. [Idle whole-character prototype](../../src/assets/pixel/character/poses/idle-front.png) plus the relevant accepted pose/expression/variant/action PNGs — identity and silhouette references, not edit targets or layer sources.
4. [Runtime 16px icon contact sheet](../../src/assets/pixel/ui/runtime-16/previews/runtime-icons-contact-sheet.png) — runtime line weight and pixel-density reference for effects/drill icons. The accepted 32px contact sheet is detail reference only.
5. `src/assets/pixel/materials/previews/*-3x3.png` — room repeat-frequency references.
6. [Design tokens](./tokens.md) and [frontend tokens](../../src/app/design-system.css) — exact 15-color runtime palette and semantic role mapping.
7. [Layer recipes](./layer-recipes.md) — mandatory 64×64 bounds, anchors, baseline, z-order, and compatibility contract.
8. [Asset integration guide](./asset-integration.md) — current whole-character fallback behavior and the frontend coverage note that Phase A gates removing.

The character identity lock is a clearly human, compact chibi baseball player with a large head, short torso, short limbs, peach skin, visible human ears, brown side-parted hair, humanoid hands/arms/legs, and navy shoes. Do not elongate the torso or legs, create a tall/slender body variant, or introduce a muzzle, paws, fur, body-mounted animal ears, mascot head, or blob silhouette. Animal themes are clothing only.

## Phase A — first-launch appearance (release-gating)

### Manifest inventory and exact outputs

`appearanceSlots` declares nine variable families plus the fixed `bodyTypeId` schema field. `bodyTypeId` contains only `body.type-compact`; because there is one supported choice, the frontend may hide that control while still storing the fixed ID. Compact geometry is baked into both body presets, so the compact ID is one of three selectable intentional-no-render IDs and contributes no layer. The slots contain 19 selectable file-backed selections plus three intentional no-render selections. `pet.shadow.oval` is a shared composition file, bringing Phase A to **20 file-producing assets**.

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

- Deprecated save-compatibility ID: `body.type-tall` is not in `appearanceSlots`. Its committed path is retained, but it has no accepted visual promise and is not a production output. Runtime must normalize it to `body.type-compact` before lookup and persist compact on the next safe save.
- Delivered failure fallback: `pet.fallback-silhouette` → `src/assets/pixel/character/silhouettes/front-idle.png`. It is a whole character that does not preserve the selected appearance.
- Delivered whole-character prototypes: `character.silhouettes`, `character.poses`, `character.expressions`, `character.variants`, and `character.actions` under `src/assets/pixel/character/**`. They remain reference-quality prototypes/fallback presentation frames; expressions and variants must not be cropped or relabelled as modular layers, and actions are not animation cycles.
- Current normal unsupported-combination fallback: `src/assets/pixel/character/poses/idle-front.png`, with saved IDs exposed in semantic text and the coverage note visible.

### Dependency order and jobs

Do not start a dependent family until its preceding family passes anchors, palette, and layer-purity checks. This prevents later sheets from compensating for faulty base geometry.

| Order | Job | Output and manifest coverage | Export contract |
|---:|---|---|---|
| 1 | A01 shared shadow | `pet.shadow.oval` | One built-in call; 40×8 RGBA; baseline anchor `(20,0)` |
| 2 | A02 compact body preset sheet | `body.preset-rookie`, `body.preset-veteran` | One built-in call; two 64×64 RGBA cells; baseline `(32,56)`; each preset owns the complete compact chibi body geometry |
| 3 | A03 compact-geometry checkpoint | `body.type-compact` | **No ImageGen call and no file**; verify both A02 presets satisfy the shared compact silhouette and that this persisted default bypasses asset lookup |
| 4 | A04 palette maps | `color.sunset`, `color.sky`, `color.field` | **No ImageGen call**; deterministic token-to-index export; three opaque 16×1 RGB/indexed files |
| 5 | A05 face sheet | `face.cheerful`, `face.calm` | One built-in call; two 64×64 RGBA feature-only cells; `faceCenter (32,24)` |
| 6 | A06 eye sheet | `eyes.round`, `eyes.keen` | One built-in call; two 64×64 RGBA feature-only cells; `eyeLine (32,22)` |
| 7 | A07 lip sheet | `lips.smile`, `lips.neutral` | One built-in call; two 64×64 RGBA feature-only cells; `mouthLine (32,30)` |
| 8 | A08 hair sheet | all three `hair.*` IDs | One built-in call; three 64×64 RGBA hair-only cells; `hairTop (32,12)`; every style cap-compatible |
| 9 | A09 jersey sheet | both `costume.jersey-*` IDs | One built-in call; two 64×64 RGBA garment-only cells; `jerseyCollar (32,38)` |
| 10 | A10 cap | `costume.cap-navy` | One built-in call; one 64×64 RGBA accessory-only cell; `capCrown (32,10)` |
| 11 | A11 handheld sheet | `costume.handheld-glove`, `costume.handheld-ball` | One built-in call; two 64×64 RGBA accessory-only cells; `rightHand (45,43)` |

Shared contract for all 64×64 layers:

- Use the manifest's order and z-indices: shadow → body preset → body type (fixed no-render schema slot) → color remap → face → eyes → lips → hair → jersey → cap → handheld → state effect.
- Use baseline `(32,56)` and the named family anchors above on an integer grid. A sheet cell is always placed into the exact native canvas; do not crop each result to its visible pixels.
- Keep the compact chibi silhouette invariant across both body presets and every layer. No layer may lengthen the torso, legs, arms, or total perceived body height. Do not use `body.type-tall` or its historical bytes as a generation reference.
- Preserve layer purity. A feature layer contains no head/body; hair contains no face or cap; a jersey contains no skin, hair, cap, handheld, shadow, or background; accessories contain only their declared object.
- Treat palette remapping as a deterministic render operation over indexed base pixels. Generated RGB guesses must never enter the three palette files.
- Keep the current `idle-front.png` whole-character fallback and coverage note active while any required selected layer is missing, rejected, or not wired into both first-launch preview and persisted Room rendering. A missing file must never produce a partially assembled player.
- All three intentional no-render selections (`body.type-compact`, `costume.cap-none`, and `costume.handheld-none`) bypass lookup and render nothing for their slots; they must not trigger the fallback.

### Combination QA and visual sampling

The selectable Cartesian appearance space is:

`2 body presets × 1 fixed compact body type × 3 colors × 3 hair styles × 2 faces × 2 eyes × 2 lips × 2 jerseys × 2 caps × 3 handhelds = 1,728 combinations`.

Automated composition is exhaustive. A deterministic test must render all 1,728 combinations at 64×64 and assert: every manifest lookup resolves or is an intentional `none`; every row uses `body.type-compact`; output bounds and baseline are stable; transparent corners remain transparent; no pixels appear below y=56 unless explicitly allowed; palette is legal; no layer is silently omitted; and no composited output is empty. The run must also compare per-layer masks to detect cross-family pixel contamination, forbidden overlap/double outlines, cap/hair intersection violations, elongated-body drift, and pixels cropped at canvas edges. Save machine-readable failures keyed by all ten selected IDs. Add a compatibility test that loads `body.type-tall`, proves it normalizes to compact before lookup, and proves the tall file is never requested.

Human visual review uses exactly 28 distinct rows; it must not claim review of all 1,728:

| Visual sample set | Count | Required coverage |
|---|---:|---|
| Deterministic pairwise set | 10 | Generate with a fixed-seed greedy pairwise algorithm in manifest option order. The 10-row fixture must prove coverage of all 216 cross-family value pairs, including the fixed compact ID, and is checked in as evidence. |
| Compact geometry stress | 8 | Rookie/veteran × cap on/off × handheld present/none, always using compact; rotate colors, hair, features, and jerseys without duplicating a pairwise row. Reject any row whose torso or limbs visually elongate. |
| Accessory stress | 6 | Each hair with cap on and off; include glove, ball, and none across both jerseys, prioritizing ponytail/cap and right-hand intersections. |
| Context proof | 4 | Default and maximum-contrast selections in first-launch Setup preview and persisted Room, each at logical scale 1 and integer 2×. |

The pairwise fixture is generated and checked in as QA evidence after assets exist. Review contact sheets at native scale and nearest-neighbor 2×/3×. Record defects by combination IDs and regenerate only the responsible family/job.

### Phase A acceptance and manifest promotion

Phase A passes only when all of the following are true:

1. All 20 file-producing assets exist at exact manifest paths and match format, dimensions, frame count, alpha/opacity, anchors, and palette; all three intentional no-render entries remain `path: null`, `frames: 0`, and `format: none`. The deprecated tall entry is excluded and remains non-selectable/non-gating.
2. Prompt records identify every reference image's role; deterministic palette-map source values and index order are recorded separately.
3. Automated asset checks and the exhaustive 1,728-combination composition run pass with zero unresolved IDs, empty composites, crop, illegal colors, layer impurity, elongated silhouettes, or anchor violations; the legacy-normalization test proves `body.type-tall` resolves to compact without loading tall art.
4. A separate visual reviewer accepts compact human identity, family consistency, cap/hair compatibility, accessory alignment, and all 28 rows in the bounded visual sampling matrix at native and integer scales.
5. Setup preview, review confirmation, saved Room, and Costume editor render the same selected combination; persistence/reload and all intentional-none cases pass.
6. Missing/corrupt required layers still switch atomically to `pet.fallback-silhouette`, preserve accessible selected-ID text, and expose only the privacy-safe missing asset ID.

Promote a Phase A manifest entry from `placeholder` only in the dedicated accepted family commit that contains its source, extracted runtime file(s), prompt/evidence, and manifest update. Do not mark the Phase complete based on contact sheets or isolated layers. The frontend coverage note in `asset-integration.md` and the UI may be removed only after every Phase A entry is promoted, composition/persistence checks pass, and the modular renderer is the default in Setup and Room. Until then, keep the whole-sprite fallback active.

## Later phases — non-gating until Phase A passes

No later job is dropped. It may be researched in parallel, but it must not take production/review capacity needed to close Phase A.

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
