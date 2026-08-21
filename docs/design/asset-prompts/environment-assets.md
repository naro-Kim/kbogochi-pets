# Kbogochi Environment and UI Pixel Assets

## Status

- **Version:** 1.0
- **Owner:** Environment/UI Asset Designer
- **Generation mode:** Built-in ImageGen with the style sheet and revised room concept as references
- **Accepted source/decor format:** PNG; 32 × 32 native pixels
- **Compact functional runtime:** deterministic 16 × 16 derivatives documented in `runtime-icon-derivatives.md`
- **Rendering:** nearest-neighbor only (`image-rendering: pixelated`)
- **Palette:** the named colors in `docs/design/tokens.md`; exported runtime assets are restricted to those RGB values plus transparent pixels

These assets translate the visual vocabulary in `pixel-game-style-sheet-v1.png` and `pixel-game-room-concept-v2.png` into small production candidates. The 32×32 decor files are used at native size. The 32×32 action/status/ability/state files are accepted source art for committed 16×16 runtime derivatives; compact browser controls do not downscale them. Neither set replaces accessible text labels or state copy.

## Asset index

### Action and game-state icons

| Vocabulary | Asset path | Visual |
|---|---|---|
| Train | `src/assets/pixel/ui/actions/train.png` | Dumbbell |
| Eat | `src/assets/pixel/ui/actions/eat.png` | Hamburger |
| Play | `src/assets/pixel/ui/actions/play.png` | Baseball |
| Rest | `src/assets/pixel/ui/actions/rest.png` | Bed |
| Costume | `src/assets/pixel/ui/actions/costume.png` | Home jersey |
| Health | `src/assets/pixel/ui/status/health.png` | Coral heart |
| Mood | `src/assets/pixel/ui/status/mood.png` | Sun-yellow star |
| Energy | `src/assets/pixel/ui/status/energy.png` | Sky-blue lightning |
| Pitching ability | `src/assets/pixel/ui/ability/pitching.png` | Moving baseball |
| Position ability | `src/assets/pixel/ui/ability/position.png` | Fielder glove |
| Active timer | `src/assets/pixel/ui/state/active-clock.png` | Navy stopwatch |
| Result ready | `src/assets/pixel/ui/state/result-ready.png` | Gift and sparkles |
| Recovery | `src/assets/pixel/ui/state/recovery.png` | Medical kit |
| Retry | `src/assets/pixel/ui/state/retry.png` | Circular arrow |
| Warning | `src/assets/pixel/ui/state/warning.png` | Exclamation triangle |

The functional paths in this table are accepted 32×32 sources. Current application imports resolve to matching files under `src/assets/pixel/ui/runtime-16/`, except Retry, which is not exposed by the runtime module and has no derivative.

### Clubhouse decor icons

| Vocabulary | Asset path |
|---|---|
| Baseball | `src/assets/pixel/ui/decor/baseball.png` |
| Bat | `src/assets/pixel/ui/decor/bat.png` |
| Glove | `src/assets/pixel/ui/decor/glove.png` |
| Cap | `src/assets/pixel/ui/decor/cap.png` |
| Duffel | `src/assets/pixel/ui/decor/duffel.png` |
| Pennant | `src/assets/pixel/ui/decor/pennant.png` |
| Trophy | `src/assets/pixel/ui/decor/trophy.png` |
| Plant | `src/assets/pixel/ui/decor/plant.png` |
| Lineup clipboard | `src/assets/pixel/ui/decor/lineup-clipboard.png` |
| Settings | `src/assets/pixel/ui/decor/settings.png` |

### Room material tiles

| Surface | Asset path | Intended use |
|---|---|---|
| Vertical warm wood | `src/assets/pixel/materials/wood-wall.png` | Clubhouse wall paneling |
| Horizontal warm wood | `src/assets/pixel/materials/wood-floor.png` | Room floorboards |
| Navy metal | `src/assets/pixel/materials/locker-metal.png` | Locker doors and metal storage |
| Grass | `src/assets/pixel/materials/grass-rug.png` | Infield rug and green textile detail |
| Cream paper | `src/assets/pixel/materials/cream-paper.png` | Lineup cards, notes, modal paper details |
| Dark stained wood | `src/assets/pixel/materials/dark-wood.png` | Bench, shelf, desk, and bat-rack surfaces |

All six tiles are 32 × 32 opaque RGB PNGs. Their 3 × 3 inspection renders are in `src/assets/pixel/materials/previews/`. Mirrored source quadrants make the left/right and top/bottom edge pixel pairs identical; the repetition itself remains deliberately legible at this small scale. Avoid covering a large full-screen area with one undisturbed tile—break it with room geometry and decor.

## Source and preview artifacts

- `src/assets/pixel/ui/source/ui-icon-atlas-chroma-v1.png` — built-in ImageGen result on a flat removable magenta background.
- `src/assets/pixel/ui/source/ui-icon-atlas-transparent-v1.png` — full-resolution chroma-key removal result.
- `src/assets/pixel/ui/previews/ui-icons-contact-sheet.png` — 5 × 5 visual review sheet for the 25 native exports.
- `src/assets/pixel/materials/source/material-atlas-v1.png` — built-in ImageGen material source.
- `src/assets/pixel/materials/previews/*-3x3.png` — repeatability inspection renders, not runtime textures.

## Final generation prompts

### Transparent icon atlas

```text
Use case: stylized-concept
Asset type: production game UI icon sprite atlas source
Input images: Image 1 is the authoritative pixel-art style reference; Image 2 is the authoritative clubhouse environment and UI reference.
Primary request: Create a clean 5-column by 5-row atlas of exactly 25 separate pixel-art icons, one centered icon per equal square cell, in this strict row-major order:
row 1: training dumbbell, food hamburger, play baseball, rest bed, costume jersey;
row 2: health heart, mood five-point star, energy lightning bolt, pitching baseball, position fielder glove;
row 3: active timer clock, result-ready gift with two sparkles, recovery medical kit, retry circular arrow, warning exclamation triangle;
row 4: decor baseball, wooden bat, glove, navy cap with a simple cream K, navy duffel bag with a simple cream K;
row 5: navy pennant with a simple cream K, gold trophy, small green potted plant, cream lineup clipboard, settings gear.
Scene/backdrop: perfectly flat solid #ff00ff chroma-key background for local background removal, also visible as consistent gutters between every icon.
Style/medium: authentic hand-pixeled game UI assets, crisp nearest-neighbor pixel clusters, strict 1-pixel dark #20233B outlines, one midtone, one shadow and one highlight per material; match the cozy late-1990s handheld baseball clubhouse references exactly.
Composition/framing: perfectly regular 5x5 grid with broad equal gutters, identical icon scale and padding, no cell borders, no labels, no text except the single-letter K marks specified.
Color palette: only #20233B, #4A526D, #FFF6D5, #F4DFB3, #2F4C8A, #6EB6E9, #42A99C, #70B45A, #FFC95A, #F28B4B, #E96168, #8D6AAE, #B96E46, #754534.
Constraints: exactly 25 icons; each icon is opaque and visually isolated; background must be one uniform #ff00ff with no shadows, gradients, texture, reflections or lighting variation; do not use #ff00ff anywhere in icons; no cast shadows; no antialiasing; no blur; no rounded app-icon containers; no words; no watermark; no extra objects.
```

### Material atlas

```text
Use case: stylized-concept
Asset type: production tileable pixel-game material texture atlas source
Input images: Image 1 is the authoritative pixel-art style reference; Image 2 is the authoritative clubhouse environment reference.
Primary request: Create a clean 3-column by 2-row atlas of exactly six edge-to-edge square pixel material swatches in this strict row-major order: warm vertical wood wall paneling; warm horizontal parquet/plank floor; navy painted locker metal with sparse horizontal vent marks; green grass rug fibers; cream paper with sparse faint horizontal rule lines; dark stained furniture wood.
Style/medium: authentic hand-pixeled environmental textures, crisp nearest-neighbor pixel clusters, no antialiasing, no blur, limited palette and 1-pixel material details matching the references.
Composition/framing: six equal square cells filling the canvas, separated only by straight 8-pixel solid #20233B divider bands; each cell is flat orthographic texture with no perspective and no lighting vignette.
Color palette: use only the clubhouse token family #20233B, #4A526D, #FFF6D5, #F4DFB3, #2F4C8A, #6EB6E9, #42A99C, #70B45A, #FFC95A, #F28B4B, #E96168, #8D6AAE, #B96E46, #754534.
Materials/textures: low-frequency, non-directional variation within each named material; avoid unique focal knots, logos, text, numbers, borders inside cells, cast shadows or perspective seams.
Constraints: exactly six swatches; opaque image; no labels; no glyphs; no watermark; no extra objects; practical repeating texture source; no gradients, blur, shine, noise, photorealism or perspective.
```

## Export and validation evidence

The built-in output was copied into the project before processing. The icon atlas was converted with the installed `remove_chroma_key.py` helper using border auto-key sampling, soft matte, despill, transparent threshold 12, and opaque threshold 220. The helper detected `#f903f2`, removed 1,151,687 pixels, and reported 23,300 partially transparent pixels at atlas resolution.

Accepted source/decor exports were cropped by fixed row-major cells, trimmed to their non-transparent bounds, resized with nearest-neighbor sampling, centered in 32 × 32 canvases, and remapped to the token palette. Validation results:

- 25 of 25 icon PNGs are exactly 32 × 32 RGBA.
- 25 of 25 icon PNGs contain both fully transparent and fully opaque pixels.
- Opaque subject coverage ranges from 238 to 656 pixels, avoiding empty or full-canvas exports.
- 6 of 6 material PNGs are exactly 32 × 32 opaque RGB.
- All visible runtime pixels use one of the 14 declared clubhouse token colors; all runtime alpha values are binary (0 or 255).
- 6 of 6 material tiles have zero RGB delta between corresponding left/right edge pixels and between corresponding top/bottom edge pixels.
- Visual inspection passed for the icon contact sheet and all six 3 × 3 repeat previews.

## Limitations and use rules

- The result-ready gift and recovery kit are status symbols, not literal rewards or medical advice; keep their accessible labels explicit.
- `K` marks are concept artwork and may need replacement if the project adopts a finalized monogram.
- The icon atlas was produced at high resolution and reduced to the accepted 32×32 source/decor scale; a future hand-pixel cleanup pass can further regularize individual single-pixel curves.
- When accepted functional source art changes, regenerate and revalidate its 16×16 derivative rather than allowing the browser to resize the 32×32 file.
- Material tiles intentionally expose a compact handheld-game repeat. Use them inside bounded room surfaces with furniture and decor overlays.
- Do not tint state icons to convey meaning by color alone. Pair them with labels and the interaction-state rules in `docs/design/tokens.md`.
