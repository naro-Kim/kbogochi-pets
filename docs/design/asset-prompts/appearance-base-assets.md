# Appearance Base Assets — Prompt and Acceptance Record

> Historical v1 provenance: refined-character-v2 has replaced the runtime body
> and feature pixels. Current generation, extraction, palette, and visual
> acceptance are recorded in
> [Appearance Refined Style v2](./appearance-refined-style-v2.md). The compact
> no-render and deprecated-tall decisions below remain authoritative.

## Scope

This record covers the first-launch composable appearance base lane only. The
accepted runtime exports are the pet shadow, two compact-geometry body presets,
three executable palette remaps with six precomputed body derivatives, two
face-mark layers, two eye layers, and two mouth layers. Hair and costume layers
remain separate production lanes, but read-only jersey/cap assets are included
in palette proof previews.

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

### J07 — Body-type proposal disposition

> Produce exactly two sparse additive body-type overlays in a strict two-column
> grid: compact at left and tall at right. Draw only minimal body contour/accent
> marks for a separately rendered 64×64 body. Do not draw a complete character,
> head fill, facial feature, skin, costume, equipment, shadow, or background.

- Built-in source: `pet/source/base/body-types-chroma-v1.png`
- Key-removed source: `pet/source/base/body-types-transparent-v1.png`
- Fixed-grid nearest-neighbor evidence:
  `pet/source/base/body-types-fixed-grid-extraction-v1.png`
- Historical exports retained but not accepted by this remediation:
  `pet/body/type-compact.png`, `pet/body/type-tall.png`

Product direction supersedes the original proposal. Compact is the fixed body
geometry already baked into both `preset-rookie` and `preset-veteran`; its
`body.type-compact` persisted value is an accepted intentional no-render/default,
not an additional sprite. Tall/long geometry is rejected and
`body.type-tall` is deprecated; it must not be offered as a selectable asset.
Neither historical body-type PNG is modified or included in current acceptance,
derivatives, combinations, or previews. Separate manifest/application work now
resolves compact without a file and normalizes legacy tall saves to compact;
those changes are not part of this asset commit.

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
| Shadow | Coherent stepped 40×8 oval | Visible manifest anchor `(20,0)`; transparent corners |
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

`pet/source/base/palette-contract.json` is the canonical executable contract.
Source body pixels must use the exact token RGB assigned to slots 0–14; the
derivation tool rejects any other visible RGB. Theme columns below are the exact
token emitted for the source token in that row.

| Slot | Canonical source token / RGB | Sunset | Sky | Field |
|---:|---|---|---|---|
| 0 | ink `#20233B` | ink | ink | ink |
| 1 | ink-soft `#4A526D` | wood-dark | navy | teal |
| 2 | paper `#FFF6D5` | paper | paper | paper |
| 3 | cream `#F4DFB3` | cream | cream | cream |
| 4 | navy `#2F4C8A` | coral | sky | grass |
| 5 | sky `#6EB6E9` | orange | sky | teal |
| 6 | teal `#42A99C` | coral | teal | grass |
| 7 | grass `#70B45A` | sun | teal | grass |
| 8 | sun `#FFC95A` | sun | sky | grass |
| 9 | orange `#F28B4B` | orange | navy | teal |
| 10 | coral `#E96168` | coral | coral | coral |
| 11 | plum `#8D6AAE` | plum | plum | plum |
| 12 | wood `#B96E46` | wood | wood | wood |
| 13 | wood-dark `#754534` | wood-dark | wood-dark | wood-dark |
| 14 | night `#18243D` | night | night | night |
| 15 | reserved; no source RGB | paper sentinel | paper sentinel | paper sentinel |

Transparency is outside the indexed table. Alpha 0 bypasses lookup and is
emitted as transparent black. Alpha 255 must resolve exactly to a slot 0–14
source RGB. Partial alpha, unknown RGB, and implicit slot-15 fallback are errors.
Slot 15 is deliberately unassignable in version 1; changing that rule requires a
contract-version increment and regenerated derivatives.

The current checked-in remap scope is `body-preset`. It excludes body-type
overlays, shadow, face, eyes, lips, hair, costume, effects, and room art. Adding
a new remappable kind requires a contract-version increment. No CSS filter,
browser canvas, blending, dithering, interpolation, or color-profile conversion
is part of the algorithm.

`pet/source/base/derive-body-palettes.mjs` is dependency-free Node tooling. It
decodes 8-bit non-interlaced PNG scanlines, validates canonical source RGB and
binary alpha, replaces each visible RGB with the same-slot theme target, and
encodes deterministic filter-0 PNGs with zlib level 9:

```sh
node src/assets/pixel/pet/source/base/derive-body-palettes.mjs --write
node src/assets/pixel/pet/source/base/derive-body-palettes.mjs --check
```

`--check` regenerates all strips and derivatives in memory, requires byte
equality, and enforces at least 20 pairwise visible RGB differences for each
preset. Exact-color outputs:

- `palettes/color-{sunset,sky,field}.png` — opaque RGB 16×1 strips.
- `pet/body/derived/rookie-{sunset,sky,field}.png` — three RGBA 64×64 bodies.
- `pet/body/derived/veteran-{sunset,sky,field}.png` — three RGBA 64×64 bodies.

The principal cream head/skin fill, dark outline, and warm wood shadows remain
stable so every theme stays recognizably human. Theme color appears in the
ear/cheek edge, neck, exposed arm, and boot accents that survive jersey coverage.

Review artifacts:

- `pet/previews/base/palette-remaps-32x.png`
- `pet/previews/base/body-palette-derivatives-4x.png` — rows rookie/veteran;
  columns sunset/sky/field.
- `pet/previews/base/palette-jersey-composed-4x.png` — the same order with hair,
  cap, and home/away jerseys composited above each derivative.

## Acceptance evidence

Both deterministic tools pass in `--check` mode:

```sh
node src/assets/pixel/pet/source/base/build-shadow-previews.mjs --write
node src/assets/pixel/pet/source/base/build-shadow-previews.mjs --check
```

- `derive-body-palettes.mjs` proves every palette strip and all six derivative
  PNGs are byte-exact outputs of the checked-in contract.
- Rookie derivatives have 126 pairwise visible RGB differences before costume;
  veteran derivatives have 166.
- After either jersey is drawn above the derivative, rookie themes retain
  68–70 pairwise changed pixels and veteran themes retain 99–100. The enforced
  post-jersey minimum is 60 pixels.
- `build-shadow-previews.mjs` proves the 40×8 shadow visibly contains manifest
  anchor `(20,0)`, retains transparent corners, and reproduces all current base
  previews byte-for-byte.

Structural validation also confirms:

- Body presets and all six derivatives are exact 64×64 RGBA with binary alpha,
  canonical/palette-legal RGB only, transparent corners, and no visible pixels
  below y=56.
- All derivative alpha masks are identical to their canonical source preset.
- Both body bounds remain centered on x=32; the head center `(32,24)` remains
  opaque in every derivative.
- Round and keen eye bounds center at `(32,22)` and the neutral mouth bound at
  `(32,30)`.
- Compact geometry is already present in both body presets. No accepted
  body-type overlay is required or included in verification.

Visual review artifacts:

- `pet/previews/base/appearance-base-contact-sheet-4x.png` — individual family
  purity and registration on a contrasting checker; body-type overlays are
  excluded.
- `pet/previews/base/appearance-base-composites-4x.png` — four representative
  preset × color × face × eyes × lips combinations with the corrected shadow
  behind the body. Each reads as a clearly human bald base with visible human
  ears, arms, hands, legs, and shoes.
- `pet/previews/base/shadow-anchor-preview-16x.png` — nearest-neighbor proof that
  the coherent oval reaches top-center anchor `(20,0)` without filling corners.

## Known limitations and handoff

- These review composites are intentionally bald and wear only a neutral safe
  underlayer. Hair, jersey, cap, and handheld assets complete the first-launch
  appearance in their separate lane and must be composited above these layers.
- `body.type-compact` is an accepted intentional no-render/default ID because
  compact geometry is baked into both presets. `body.type-tall` is rejected and
  deprecated. Its historical PNG remains untouched solely for repository/save
  compatibility and is neither selectable nor rendered by the current runtime.
- Frontend integration should import the six checked-in body derivatives. It
  does not need browser canvas or CSS color filters. The 16×1 strips and contract
  remain the authoritative source for regeneration and future native consumers.
- Browser integration, packaged Windows/macOS rendering, and full hair/costume
  compatibility are outside this asset-only commit and are not claimed here.
