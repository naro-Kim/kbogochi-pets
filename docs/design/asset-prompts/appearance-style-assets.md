# Kbogochi composable appearance style assets

> Historical v1 provenance: refined-character-v2 has replaced the runtime hair
> and costume pixels. Current generation, extraction, palette, and visual
> acceptance are recorded in
> [Appearance Refined Style v2](./appearance-refined-style-v2.md).

This lane supplies the first-launch hair and costume layers declared by `docs/design/asset-manifest.json`. The assets are independent 64×64 overlays, not whole-character sprites. They preserve the clearly human chibi identity from the approved style sheet and corrected room concept while keeping face, skin, body, and unrelated costume pixels out of every layer.

## Runtime inventory

| Selection | Runtime path | Manifest anchor | Visible bounds | Visible pixels |
| --- | --- | --- | --- | ---: |
| Short side-part | `src/assets/pixel/pet/hair/short-side-part.png` | `hairTop (32,12)` | `(18,8)–(45,27)` | 271 |
| Curly crop | `src/assets/pixel/pet/hair/curly-crop.png` | `hairTop (32,12)` | `(17,8)–(46,28)` | 311 |
| Ponytail | `src/assets/pixel/pet/hair/ponytail.png` | `hairTop (32,12)` | `(16,9)–(51,32)` | 373 |
| Home jersey | `src/assets/pixel/pet/costume/jersey-home.png` | `jerseyCollar (32,38)` | `(18,35)–(45,56)` | 359 |
| Away jersey | `src/assets/pixel/pet/costume/jersey-away.png` | `jerseyCollar (32,38)` | `(18,35)–(45,56)` | 355 |
| Navy cap | `src/assets/pixel/pet/costume/cap-navy.png` | `capCrown (32,10)` | `(17,3)–(46,15)` | 277 |
| Fielding glove | `src/assets/pixel/pet/costume/handheld-glove.png` | `rightHand (45,43)` | `(42,36)–(53,49)` | 120 |
| Baseball | `src/assets/pixel/pet/costume/handheld-ball.png` | `rightHand (45,43)` | `(42,40)–(48,46)` | 36 |

`costume.cap-none` and `costume.handheld-none` intentionally remain fileless. Their manifest `path: null`, `frames: 0`, and `format: none` contracts are the render behavior; no transparent placeholder PNG should be added for either option.

## Authoritative references

- `docs/design/concepts/pixel-game-style-sheet-v1.png`
- `docs/design/concepts/pixel-game-room-concept-v2.png`
- `src/assets/pixel/character/poses/idle-front.png`
- `src/assets/pixel/character/variants/home.png`
- `src/assets/pixel/character/variants/away.png`
- `src/assets/pixel/character/sheets/costumes.png`

The concept images establish identity, silhouette, costume language, and material treatment. The accepted 64×64 prototype sprites establish runtime scale. Generated sources are not treated as registration truth; the manifest anchors are.

## Generation workflow

The initial production pass used four independent built-in ImageGen calls: hair, jerseys, cap, and handheld accessories. A fifth built-in edit call redrew only the hair atlas after review found that the cap hid too many identifying pixels. No CLI/API fallback or model downgrade was used.

The initial generator outputs returned RGBA PNGs with already-transparent backgrounds even though the prompts requested a flat green chroma key. Because their border alpha was already zero, running `remove_chroma_key.py` would have sampled transparency instead of a key color and risked damaging valid pixels. Those v1 sources were therefore processed directly as alpha PNGs. The v2 hair-remediation output correctly returned a flat `#05F810` key and was converted with the installed helper using border sampling, soft matte, thresholds `12/220`, and despill. The helper removed 1,244,599 keyed pixels and reported 13,265 partially transparent source pixels before the deterministic binary-alpha runtime reduction.

| Group | Generated source | Fixed grid |
| --- | --- | --- |
| Hair, historical | `src/assets/pixel/pet/source/style/hair-atlas-v1.png` | 3 equal columns; superseded |
| Hair, remediation chroma source | `src/assets/pixel/pet/source/style/hair-atlas-chroma-v2.png` | 3 equal columns |
| Hair, remediation transparent source | `src/assets/pixel/pet/source/style/hair-atlas-v2.png` | 3 equal columns; current extractor input |
| Jerseys | `src/assets/pixel/pet/source/style/jersey-atlas-v1.png` | 2 equal columns |
| Cap | `src/assets/pixel/pet/source/style/cap-navy-v1.png` | 1 square cell |
| Handhelds | `src/assets/pixel/pet/source/style/handheld-atlas-v1.png` | 2 equal columns |

`src/assets/pixel/pet/source/style/extract-layers.swift` performs deterministic fixed-cell extraction, alpha-bound cropping, nearest-neighbor reduction, manifest registration, face-window cleanup for hair, binary-alpha enforcement, token-palette quantization, preview construction, and validation. On the current macOS command-line-tools installation it is run with:

```sh
swift \
  -sdk /Library/Developer/CommandLineTools/SDKs/MacOSX14.5.sdk \
  -module-cache-path /tmp/kbogochi-swift-cache \
  src/assets/pixel/pet/source/style/extract-layers.swift
```

## Final prompts

### Initial hair atlas (superseded)

```text
Use case: stylized-concept
Asset type: source atlas for composable first-launch pixel-game hair layers
Primary request: Create a clean 3-column sprite atlas containing exactly three isolated human hairstyles: short side-part, curly crop, and low ponytail. These must match the clearly HUMAN chibi baseball player in the Kbogochi polished late-1990s handheld style. Show HAIR PIXELS ONLY, as if lifted from the front-facing character head: dark warm brown hair, cap-compatible low crown, visible forelock and side locks, ponytail small and behind the right side. No head, face, skin, eyes, ears, neck, body, clothing, hat, text, labels, cell borders, or shadow.
Scene/backdrop: perfectly flat solid #00FF00 chroma-key background, one uniform color, no lighting variation, floor, texture, grid, or frame. Do not use green anywhere in the assets.
Style/medium: crisp deliberately placed square pixels, dark navy 1-pixel-equivalent outline, two-step hard-edged brown shading, no antialiasing, gradients, blur, or semi-transparent pixels.
Composition/framing: exact equal-width 3-column horizontal atlas; each hairstyle centered in its cell at identical scale with generous padding; front orthographic view; no overlap.
Color palette: outline #15213B or near match; hair dark brown #603C2D and highlight brown #A05B32 only.
Constraints: each cell contains only the declared hair layer pixels; cap-compatible silhouette; no pixels below the equivalent of y=34 in a square character canvas; transparent-removal-ready; no watermark.
```

### Cap-visibility hair remediation (current)

```text
Use case: style-transfer
Asset type: remediation source atlas for three composable Kbogochi hair layers
Input images: Image 1 is the existing three-column hair atlas to redraw; Image 2 is the exact runtime cap that will be composited above every hair layer; Image 3 is the authoritative Kbogochi pixel-game style and human character identity reference.
Primary request: Redraw Image 1 as exactly three isolated front-facing HUMAN hairstyles in a strict equal-width horizontal 3-column atlas, left to right: SHORT SIDE-PART, CURLY CROP, PONYTAIL. Each hairstyle must remain unmistakably identifiable after Image 2 is layered above it.
Required cap-on identity:
- SHORT SIDE-PART: retain a strong asymmetric brown fringe below the cap brim plus one longer side-lock, with the opposite side visibly shorter.
- CURLY CROP: retain multiple separated round curl clusters below both cap side panels and below the brim; do not collapse into a smooth arch.
- PONYTAIL: retain a clearly separated tied rear/right-side tail extending below and outside the cap, plus a modest front lock.
Layer purity: HAIR PIXELS ONLY. No cap, head, face, peach skin, eyes, eyebrows, ears, neck, body, jersey, shadow, labels, borders, or unrelated pixels.
Face safety: hair may frame the face but must leave the eye rectangle and central face open. The runtime eye area is x=24..39, y=19..24 on a 64x64 canvas and the mouth center is x=29..34, y=29..30. Distinctive central fringe must end above the eyes; side locks and ponytail may continue outside the eye rectangle.
Scene/backdrop: perfectly flat solid #00FF00 chroma-key background, one uniform color, no texture, shadow, floor, frame, labels, dividers, or lighting variation. Do not use green in the hairstyles.
Style/medium: crisp polished late-1990s handheld pixel art, deliberately square pixel clusters, 1-pixel-equivalent dark outline, hard two-step brown shading, no antialiasing, gradients, blur, fuzzy edges, or semi-transparent detail.
Color palette: dark outline near #20233B or #18243D; hair shadow #754534; hair highlight #B96E46 only.
Composition/framing: exact 3-column horizontal atlas with equal cells, identical head scale and hairTop registration, generous padding, no overlap. Preserve more below-brim silhouette than the old atlas while remaining cap-compatible.
Constraints: all three must differ in silhouette, not only shading; no text, watermark, cast/contact shadow, extra object, or cropped hair.
```

### Jersey atlas

```text
Use case: stylized-concept
Asset type: source atlas for composable first-launch pixel-game jersey layers
Primary request: Create a clean 2-column sprite atlas containing exactly two isolated front-facing baseball jersey-and-pants garment layers: home and away. Match the Kbogochi HUMAN chibi player proportions. GARMENT PIXELS ONLY, as if lifted from the front-facing character: short-sleeve button jersey, tiny K on left chest, belt, pants, and shoes only where the garment layer requires them; empty cutouts for head, neck, forearms, hands, and legs. Home is warm cream with navy trim and navy belt; away is cool gray with navy trim and navy belt. Both share the exact same collar, shoulder, sleeve, torso, belt, pants, and foot anchors.
Scene/backdrop: perfectly flat solid #00FF00 chroma-key background with no texture, shadows, grid, frame, labels, or lighting variation. Do not use green anywhere in the assets.
Style/medium: crisp late-1990s handheld pixel art, deliberately square pixels, 1-pixel-equivalent dark navy outline, two-step hard-edged shading, no antialiasing, gradients, blur, or semi-transparent pixels.
Composition/framing: exact equal-width 2-column horizontal atlas; garments centered at identical scale with generous padding and same baseline; no overlap.
Color palette: #15213B navy outline; #FFF4D6 cream; #E9D7AF shadow; #9AA1A8 gray; #66717E gray shadow.
Constraints: no character body, face, hair, skin, eyes, ears, hat, glove, ball, room, shadow, caption, border, or watermark; no pixels below equivalent y=56 in square character canvas.
```

### Navy cap

```text
Use case: stylized-concept
Asset type: source image for composable first-launch pixel-game cap layer
Primary request: Create exactly one isolated front-facing navy-and-cream baseball cap layer matching the Kbogochi HUMAN chibi player. CAP PIXELS ONLY: navy side/crown panels, warm cream front panel, short coral-red brim, tiny navy K centered on front. It must be shaped to sit over cap-compatible hair at crown anchor and preserve visible hair below.
Scene/backdrop: perfectly flat solid #00FF00 chroma-key background, one uniform color with no texture, shadow, floor, frame, or lighting variation. Do not use green in the cap.
Style/medium: crisp polished late-1990s handheld pixel art, deliberately square pixels, dark navy 1-pixel-equivalent outline, two-step hard-edged shading, no antialiasing, gradients, blur, or semi-transparent pixels.
Composition/framing: single isolated cap centered in a square canvas with generous padding, front orthographic view.
Color palette: #15213B outline; #173E73 and #285A91 navy; #FFF4D6 cream; #F06A4D coral brim.
Constraints: cap only; no head, face, hair, skin, ears, body, jersey, glove, ball, shadow, text except tiny K, labels, border, or watermark; no pixels below equivalent y=27 in square character canvas.
```

### Handheld atlas

```text
Use case: stylized-concept
Asset type: source atlas for composable first-launch pixel-game handheld layers
Primary request: Create a clean 2-column sprite atlas containing exactly two isolated right-hand accessories matching the Kbogochi front-facing HUMAN chibi player: a compact brown baseball fielding glove and a small white baseball with coral-red stitches. ACCESSORY PIXELS ONLY, aligned as if held beside the player's right hand. Do not include a hand or arm. The glove opening should face inward toward the missing hand; the ball is a simple readable 8-bit circle.
Scene/backdrop: perfectly flat solid #00FF00 chroma-key background with no texture, shadow, grid, frame, labels, or lighting variation. Do not use green in either accessory.
Style/medium: crisp late-1990s handheld pixel art, deliberately square pixels, dark navy 1-pixel-equivalent outline, two-step hard-edged shading, no antialiasing, gradients, blur, or semi-transparent pixels.
Composition/framing: exact equal-width 2-column horizontal atlas; each accessory centered in its cell at comparable visual scale, generous padding, no overlap.
Color palette: #15213B outline; #603C2D, #A05B32, #D48A3A glove; #FFF4D6 ball; #F06A4D stitches.
Constraints: accessory only; no body, face, hair, skin, hand, arm, jersey, cap, room, cast shadow, caption, cell border, or watermark; fit within compact region around right-hand anchor and no pixels below equivalent y=52 in square character canvas.
```

## Verification evidence

The extraction script fails closed if any runtime image violates the following gates:

- exact 64×64 RGBA canvas;
- alpha values are only `0` or `255`;
- four corners are transparent;
- nonempty visible coverage;
- every visible pixel belongs to the canonical 15-color system from `src/app/design-system.css`;
- no visible pixel occurs below `y=56`;
- the declared manifest anchor lies inside the visible layer bounds.
- every protected eye and lip pixel remains unoccluded by hair;
- each hairstyle retains at least 32 visible pixels after the cap is applied;
- every cap-on hair pair has at least 20 mask-exclusive pixels and a Jaccard similarity no greater than `0.82`.

Measured cap-on evidence:

| Hair | Exposed pixels after cap |
| --- | ---: |
| Short side-part | 153 |
| Curly crop | 202 |
| Ponytail | 241 |

| Pair | Symmetric difference | Jaccard similarity |
| --- | ---: | ---: |
| Short / curly | 55 | 0.732 |
| Short / ponytail | 128 | 0.510 |
| Curly / ponytail | 115 | 0.588 |

Visual evidence:

- `src/assets/pixel/pet/previews/style/style-layers-contact-sheet.png`
- `src/assets/pixel/pet/previews/style/style-anchor-preview.png`
- `src/assets/pixel/pet/previews/style/style-composite-preview.png`
- `src/assets/pixel/pet/previews/style/hair-cap-on-native.png`
- `src/assets/pixel/pet/previews/style/hair-cap-on-4x.png`
- three 64×64 cap-on sources in `src/assets/pixel/pet/previews/style/cap-on-*.png`
- six 64×64 composite sources in `src/assets/pixel/pet/previews/style/composite-*.png`

The contact sheet is the layer-purity review. The anchor preview draws the manifest anchor over each checkerboard cell. The dedicated native and 4× cap-on rows contain no labels, so the silhouette must carry the distinction. The accepted composite preview is rebuilt in manifest z-order from the modular rookie body, compact body-type cue, cheerful face, round eyes, smile, selected hair, jersey, optional cap, and optional handheld. Its top row demonstrates all three hairstyles without caps; its bottom row checks cap compatibility and the fileless handheld-none behavior. A whole-sprite prototype is not a valid compositing base because it already contains hair and a costume.

## Limitations

- These are generated and deterministically reduced prototype layers, not final hand-pixelled animation art.
- The tiny cap `K` and jersey `K` become abstract at 64×64 and may need a manual glyph cleanup pass.
- These front-idle layers do not provide alternate pose registrations. Action/animation layers need pose-specific costume and hair redraws or a deformation contract.
- Palette quantization intentionally favors design-system consistency over retaining every generated source shade.
