# Appearance Base Assets — Prompt and Acceptance Record

## Scope

This record covers the first-launch composable appearance base lane only. The
runtime exports implement the manifest IDs for the pet shadow, two body presets,
two additive body-type cues, three palette remaps, two face-mark layers, two eye
layers, and two mouth layers. Hair and costume layers are separate production
lanes and are intentionally absent from the base-only review composites.

All raster proposals were generated with the built-in ImageGen tool. The CLI/API
fallback and native-transparency model were not used. The three palette strips
were authored deterministically from `docs/design/tokens.md`, as required by the
generation plan.

## Authoritative reference roles

| Reference | Role |
|---|---|
| `docs/design/concepts/pixel-game-style-sheet-v1.png` | Authoritative proportions, pixel clusters, line weight, and palette mood |
| `docs/design/concepts/pixel-game-room-concept-v2.png` | Corrected clearly human identity and room-scale character reference |
| `src/assets/pixel/character/poses/idle-front.png` | Accepted 64×64 human silhouette and anchor-scale reference |
| `src/assets/pixel/character/variants/home.png` | Accepted body/costume envelope reference only; not an edit target or modular source |
| `src/assets/pixel/character/sheets/expressions.png` | Accepted eyebrow, eye, cheek, and mouth treatment reference |
| `docs/design/tokens.md` | Exact 15-color runtime palette |
| `docs/design/layer-recipes.md` | 64×64 bounds, z order, named anchors, and baseline contract |

## Built-in ImageGen prompt set

Every generated source used `stylized-concept`, a flat `#FF00FF` chroma-key
background, no text or watermark, and only the requested family. The common style
lock was crisp late-1990s handheld pixel art, square pixel clusters, one-pixel
dark contours, hard two-step shading, no gradients, blur, antialiasing, or
subpixel detail.

### J05 — Pet shadow

> Produce one centered compact horizontal oval grounding shadow as a 40×8
> logical-pixel source. The shadow is the only subject; use night and ink-soft,
> keep a hard stepped silhouette and generous padding, and include no character,
> floor, object, reflection, or cast shadow beyond the oval.

- Built-in source: `pet/source/base/shadow-chroma-v1.png`
- Key-removed source: `pet/source/base/shadow-transparent-v1.png`
- Runtime export: `pet/shadow-oval.png`

### J06 — Body presets

> Produce exactly two clearly human, front-facing base sprites in a strict
> two-column grid: rookie at left and veteran at right. Both share face center
> `(32,24)` and feet baseline `(32,56)`. Rookie has a slightly smaller relaxed
> shoulder/torso contour; veteran has subtly broader shoulders and a steadier
> stance. Include an opaque peach/cream human head with visible human ears, neck,
> hands, arms, legs, a neutral paper-colored underlayer, cream shorts, and navy
> shoes. Keep the face blank. Exclude eyes, brows, mouth, cheeks, hair, cap,
> jersey, logo, equipment, shadow, animal features, and background objects.

- Built-in source: `pet/source/base/body-presets-chroma-v1.png`
- Key-removed source: `pet/source/base/body-presets-transparent-v1.png`
- Runtime exports: `pet/body/preset-rookie.png`,
  `pet/body/preset-veteran.png`

### J07 — Body-type overlay proposals

> Produce exactly two sparse additive body-type overlays in a strict two-column
> grid: compact at left and tall at right. Draw only minimal body contour/accent
> marks for a separately rendered 64×64 body. Do not draw a complete character,
> head fill, facial feature, skin, costume, equipment, shadow, or background.

- Built-in source: `pet/source/base/body-types-chroma-v1.png`
- Key-removed source: `pet/source/base/body-types-transparent-v1.png`
- Fixed-grid nearest-neighbor evidence:
  `pet/source/base/body-types-fixed-grid-extraction-v1.png`
- Runtime exports: `pet/body/type-compact.png`, `pet/body/type-tall.png`

The generated proposal was too heavy when composited directly. A transparent
overlay cannot erase or move a base silhouette without creating gaps, so the
accepted runtime form normalizes the proposal to sparse additive cues. Compact
uses 16 waist/hip/stance pixels within `(25,41)–(38,54)`; tall uses 20 vertical
torso/leg cue pixels within `(24,36)–(39,54)`. Every cue pixel lies inside both
body presets. The type layer therefore changes contour rhythm without violating
anchors or behaving like an opaque replacement body.

### J10 — Face marks

> Produce exactly two sparse face-only groups in a strict two-column grid:
> cheerful at left and calm at right. Cheerful contains lifted human eyebrows,
> a one-pixel nose, and warm cheek marks; calm contains relaxed brows, a one-pixel
> nose, and subtler cheeks. Exclude head/skin fill, eyes, mouth, hair, body,
> costume, equipment, and animal features.

- Built-in source: `pet/source/base/faces-chroma-v1.png`
- Key-removed source: `pet/source/base/faces-transparent-v1.png`
- Runtime exports: `pet/face/cheerful.png`, `pet/face/calm.png`

### J11 — Eyes

> Produce exactly two isolated friendly front-view eye pairs in a strict
> two-column grid: round at left and keen at right. Keep identical spacing and a
> shared eye line for a 64×64 composite. Draw only dark eye pixels and paper
> highlights; exclude eyebrows, nose, cheeks, mouth, head, skin, hair, body,
> clothing, labels, and objects.

The first built-in eyes call was rejected by the image safety system before an
artifact was produced. A narrower prompt with only the style sheet and accepted
expression reference succeeded without changing the requested asset scope.

- Built-in source: `pet/source/base/eyes-chroma-v1.png`
- Key-removed source: `pet/source/base/eyes-transparent-v1.png`
- Runtime exports: `pet/eyes/round.png`, `pet/eyes/keen.png`

### J12 — Mouths

> Produce exactly two isolated mouth groups in a strict two-column grid: a tiny
> friendly open smile at left and a relaxed closed neutral mouth at right. Share
> mouth-line center `(32,30)`. Draw only mouth pixels; exclude every other facial
> or character layer, animal muzzle/whiskers, labels, and objects.

- Built-in source: `pet/source/base/lips-chroma-v1.png`
- Key-removed source: `pet/source/base/lips-transparent-v1.png`
- Runtime exports: `pet/lips/smile.png`, `pet/lips/neutral.png`

## Deterministic processing and registration

Generated sources were copied from the built-in output directory before local
processing. The installed
`skills/.system/imagegen/scripts/remove_chroma_key.py` helper performed all key
removal. Shadow, body-type, face, eye, and mouth sources use border sampling,
soft matte, thresholds 12/220, and despill. That default matte incorrectly
removed the warm peach body fill because it is close to magenta in channel
dominance. The flat body-preset sheet therefore uses the helper's hard pixel-art
path (`--auto-key border --tolerance 32`), which preserves the opaque skin fill
and yields binary source alpha without a halo.

Each two-cell sheet was split at the exact horizontal midpoint, never by visual
guessing. Cells were cropped to their non-transparent bounds, reduced with
nearest-neighbor, palette-quantized, and placed on exact runtime canvases:

| Family | Normalized content | Runtime placement |
|---|---:|---:|
| Shadow | 38×6 | `(1,1)` in 40×8 |
| Rookie body | 30×48 | `(17,9)` in 64×64 |
| Veteran body | 32×48 | `(16,9)` in 64×64 |
| Cheerful face | 22×10 | `(21,17)` in 64×64 |
| Calm face | 22×9 | `(21,18)` in 64×64 |
| Round / keen eyes | 16×6 | `(24,19)` in 64×64 |
| Smile | 8×6 | `(28,28)` in 64×64 |
| Neutral mouth | 6×2 | `(29,29)` in 64×64 |

Runtime layers use binary alpha only. All visible runtime pixels are snapped to
the 15 approved token colors. Transparent corners and the shared safety margins
are preserved. The body and feature files contain no hair, jersey, cap,
handheld, shadow, or room pixels.

## Deterministic palette-remap slots

The three files are opaque RGB, 16×1, and use this stable slot order. Repeated
paper is intentional for a safe highlight/remap slot.

| Index | Sunset | Sky | Field |
|---:|---|---|---|
| 0 | ink | ink | ink |
| 1 | ink-soft | ink-soft | ink-soft |
| 2 | paper | paper | paper |
| 3 | cream | cream | cream |
| 4 | plum | navy | grass |
| 5 | coral | sky | teal |
| 6 | orange | teal | sun |
| 7 | sun | paper | paper |
| 8 | wood | orange | orange |
| 9 | wood-dark | coral | coral |
| 10 | navy | plum | navy |
| 11 | sky | wood | sky |
| 12 | grass | wood-dark | wood |
| 13 | teal | night | wood-dark |
| 14 | night | sun | night |
| 15 | paper | grass | plum |

Files:

- `palettes/color-sunset.png`
- `palettes/color-sky.png`
- `palettes/color-field.png`

Review strip: `pet/previews/base/palette-remaps-32x.png`.

## Acceptance evidence

Automated Pillow validation passed for all 14 runtime files:

- Exact manifest dimensions and formats: one 40×8 RGBA shadow, ten 64×64
  RGBA layers, and three 16×1 opaque RGB palette maps.
- Binary runtime alpha, transparent corners, nonempty coverage, and no visible
  pixels below y=56.
- Every visible runtime RGB value belongs to the approved 15-color token set.
- Both body bounding boxes are centered on x=32 and end on baseline row y=56.
- Round and keen eye bounds center exactly at `(32,22)`; the neutral mouth bound
  centers exactly at `(32,30)`.
- The head center `(32,24)` is opaque in both body presets.
- Every face, eye, mouth, compact cue, and tall cue pixel lies inside both body
  preset silhouettes. No feature floats outside either base.
- The three 16-slot palette maps match the table above byte-for-byte.

Visual review artifacts:

- `pet/previews/base/appearance-base-contact-sheet-4x.png` — individual family
  purity and registration on a contrasting checker.
- `pet/previews/base/appearance-base-composites-4x.png` — four representative
  preset × type × face × eyes × lips combinations with the shadow behind the
  body. Each reads as a clearly human bald base with visible human ears, arms,
  hands, legs, and shoes; no muzzle, paws, fur, tail, animal ears, or mascot head
  is present.

## Known limitations and handoff

- These review composites are intentionally bald and wear only a neutral safe
  underlayer. Hair, jersey, cap, and handheld assets complete the first-launch
  appearance in their separate lane and must be composited above these layers.
- `body.type-*` is an additive visual cue, not a geometry transform. A future
  engine that supports masks/erasers may introduce more silhouette variation,
  but must preserve the current IDs and anchors.
- The palette strips are remap data, not opacity overlays. Frontend integration
  must apply indexed remapping to body pixels as specified in `layer-recipes.md`.
- Browser integration, packaged Windows/macOS rendering, and full hair/costume
  compatibility are outside this asset-only commit and are not claimed here.
