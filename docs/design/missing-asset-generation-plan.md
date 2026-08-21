# Missing Pixel Asset Generation Plan

## Purpose and boundary

This is an ImageGen-ready production plan for the placeholder entries that remain in `asset-manifest.json`. It does not authorize generation, does not claim that the assets exist, and does not promote generated drafts to accepted runtime assets. The existing whole-character sprites are reference-quality prototype fallbacks; they do not satisfy the modular layer or animation contracts below.

Manifest v2 currently has 37 placeholder entries: 35 require image files and are covered by J01–J21 below; two are intentional `none` selections with no file. The delivered fallback silhouette is outside that placeholder count.

Use the built-in ImageGen tool for every generation job. Issue **one built-in call per distinct sheet or standalone asset** so a rejected job can be regenerated without drifting an unrelated family. Do not use a single call with multiple unrelated outputs. Do not switch to the CLI/API path unless a user explicitly requests it or approves a true-native-transparency fallback after chroma-key processing fails.

## Authoritative inputs

Every call must name the role of each input:

1. `concepts/pixel-game-style-sheet-v1.png` — authoritative pixel-art proportions, materials, UI grammar, and palette mood.
2. `concepts/pixel-game-room-concept-v2.png` — authoritative corrected human character identity and clubhouse composition.
3. `src/assets/pixel/character/poses/idle-front.png` plus the relevant accepted pose/expression/variant/action PNGs — identity and silhouette references, not edit targets.
4. `src/assets/pixel/ui/runtime-16/previews/runtime-icons-contact-sheet.png` — authoritative runtime-scale line weight and pixel density reference for 16px effects/drill icons; the accepted 32px source contact sheet remains a detail reference only.
5. `src/assets/pixel/materials/previews/*-3x3.png` — accepted room material and repeat-frequency references.
6. `tokens.md` and `src/app/design-system.css` — exact 15-color runtime palette, including `night` (`#18243D`), and semantic role mapping.
7. `layer-recipes.md` — mandatory 64×64 bounds, anchors, baseline, z-order, and compatibility contract.

The character identity lock remains: a clearly human chibi baseball player with peach skin, visible human ears, brown side-parted hair, humanoid hands/arms/legs, navy shoes, and no muzzle, paws, fur, body-mounted animal ears, mascot head, or blob silhouette. Animal themes are clothing only.

## Audited generation jobs

Each row is one built-in ImageGen call. A sheet may contain only the listed, closely related assets; export each cell to the exact runtime path after review.

| Job | Built-in call output | Manifest IDs and target runtime paths | Native export | Transparency / frames |
|---|---|---|---:|---|
| J01 | Room background plate | `room.clubhouse-background` → `src/assets/pixel/room/clubhouse-background.png` | 312×158 | Opaque, 1 frame |
| J02 | Room decor plate | `room.clubhouse-decor` → `src/assets/pixel/room/clubhouse-decor.png` | 312×158 | RGBA, 1 frame |
| J03 | Room furniture plate | `room.clubhouse-furniture` → `src/assets/pixel/room/clubhouse-furniture.png` | 312×158 | RGBA, 1 frame |
| J04 | Room foreground plate | `room.clubhouse-foreground` → `src/assets/pixel/room/clubhouse-foreground.png` | 312×158 | RGBA, 1 frame |
| J05 | Pet shadow | `pet.shadow.oval` → `src/assets/pixel/pet/shadow-oval.png` | 40×8 | RGBA, 1 frame |
| J06 | Body preset sheet | `body.preset-rookie`, `body.preset-veteran` → `src/assets/pixel/pet/body/{preset-rookie,preset-veteran}.png` | 64×64 each | RGBA, 1 frame each |
| J07 | Body-type overlay sheet | `body.type-compact`, `body.type-tall` → `src/assets/pixel/pet/body/{type-compact,type-tall}.png` | 64×64 each | RGBA, 1 frame each |
| J08 | Palette-remap strip | `color.sunset`, `color.sky`, `color.field` → `src/assets/pixel/palettes/{color-sunset,color-sky,color-field}.png` | 16×1 each | Opaque indexed/RGB |
| J09 | Hair layer sheet | `hair.short-side-part`, `hair.curly-crop`, `hair.ponytail` → `src/assets/pixel/pet/hair/{short-side-part,curly-crop,ponytail}.png` | 64×64 each | RGBA, 1 frame each |
| J10 | Face layer sheet | `face.cheerful`, `face.calm` → `src/assets/pixel/pet/face/{cheerful,calm}.png` | 64×64 each | RGBA, 1 frame each |
| J11 | Eye layer sheet | `eyes.round`, `eyes.keen` → `src/assets/pixel/pet/eyes/{round,keen}.png` | 64×64 each | RGBA, 1 frame each |
| J12 | Lips layer sheet | `lips.smile`, `lips.neutral` → `src/assets/pixel/pet/lips/{smile,neutral}.png` | 64×64 each | RGBA, 1 frame each |
| J13 | Jersey layer sheet | `costume.jersey-home`, `costume.jersey-away` → `src/assets/pixel/pet/costume/{jersey-home,jersey-away}.png` | 64×64 each | RGBA, 1 frame each |
| J14 | Cap layer | `costume.cap-navy` → `src/assets/pixel/pet/costume/cap-navy.png` | 64×64 | RGBA, 1 frame |
| J15 | Handheld layer sheet | `costume.handheld-glove`, `costume.handheld-ball` → `src/assets/pixel/pet/costume/{handheld-glove,handheld-ball}.png` | 64×64 each | RGBA, 1 frame each |
| J16 | Idle animation strip | `effect.pet-idle` → `src/assets/pixel/effects/pet-idle.png` | 32×16 | RGBA, 2 × 16×16 frames |
| J17 | Training effect strip | `effect.activity-training` → `src/assets/pixel/effects/activity-training.png` | 48×20 | RGBA, 2 × 24×20 frames |
| J18 | Play effect strip | `effect.activity-play` → `src/assets/pixel/effects/activity-play.png` | 48×20 | RGBA, 2 × 24×20 frames |
| J19 | Rest effect strip | `effect.activity-rest` → `src/assets/pixel/effects/activity-rest.png` | 32×16 | RGBA, 2 × 16×16 frames |
| J20 | Result effect strip | `effect.result-ready` → `src/assets/pixel/effects/result-ready.png` | 84×20 | RGBA, 3 × 28×20 frames |
| J21 | Drill icon sheet | four `drill.icon-*` IDs → `src/assets/pixel/drills/icon-{bullpen-pitching,tee-batting,fungo-drill,conditioning}.png` | 16×16 each | RGBA, 1 frame each |

`costume.cap-none` and `costume.handheld-none` intentionally have no file and require no generation. `pet.fallback-silhouette` is already mapped to the delivered `character/silhouettes/front-idle.png` and also requires no generation.

J08 is the only asset family better authored deterministically from the approved palette values. Keep it in the audited job list because the manifest requires files, but export exact indexed swatches from the approved token mapping after the visual palette proposal is accepted; do not accept uncontrolled generated RGB values.

## Prompt and transparency workflow

Shape each call with the `stylized-concept` prompt schema:

```text
Use case: stylized-concept
Asset type: Kbogochi production pixel-game <sheet/plate/icon>
Input images: Image 1 style reference; Image 2 corrected room/human identity reference; Image 3 relevant accepted runtime asset reference.
Primary request: <only the J-row assets, exact cell order, pose/layer content, and frame count>
Style/medium: crisp late-1990s handheld pixel art; square pixel clusters; 1-pixel #20233B outline where the layer contract permits; hard two-step shading; no antialiasing, blur, gradient, or subpixel detail.
Color palette: only #20233B, #4A526D, #FFF6D5, #F4DFB3, #2F4C8A, #6EB6E9, #42A99C, #70B45A, #FFC95A, #F28B4B, #E96168, #8D6AAE, #B96E46, #754534, #18243D.
Composition: integer grid; equal cells; exact shared anchors; generous separation; no crop; no overlap between cells.
Constraints: preserve the human identity lock; no captions, labels, watermark, cast shadow, contact shadow, reflection, extra object, or unrequested frame.
```

For every transparent sheet or plate, add a perfectly flat chroma-key background. Default to `#FF00FF` because the runtime palette contains green; use `#00FF00` only when the subject contains no green/teal and magenta despill harms skin tones. Require a uniform key with no lighting, texture, floor, shadows, or key color in the subject.

After generation:

1. Copy the selected built-in output into a workspace staging directory; never reference only the default generated-image location.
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

3. Validate alpha and edge fringe. If needed, retry once with `--edge-contract 1`. Do not silently switch to CLI `gpt-image-1.5`; a true-native-transparency fallback requires explicit user approval and `OPENAI_API_KEY`.
4. Crop cells by a documented fixed grid, not visual guessing; resize only with nearest-neighbor; place into exact native canvases and anchors.

## Modular compatibility QA

Generation is not acceptance. Every modular layer must pass all combinations implied by `appearanceSlots`:

- Exact 64×64 RGBA canvas, transparent corners, shared baseline `(32,56)`, and no unintended pixels below y=56.
- Face/eyes/lips align at `faceCenter`, `eyeLine`, and `mouthLine`; hair aligns to `hairTop`/`hairFront`; jersey, cap, and handheld align to their named anchors.
- Each layer contains only its declared pixels. A face file cannot contain a head/body; a jersey cannot bake in skin, hair, cap, shadow, or background.
- Every body preset × body type × color × face × eyes × lips × hair × jersey × cap × handheld combination is checked for gaps, double outlines, overpaint, crop, and cap/hair incompatibility.
- Whole-character fallback remains visibly bounded and semantic text continues to expose selected IDs when any required layer is unavailable.

Animation/effect strips must have exact frame counts and equal integer cell sizes, no frame drift, no indefinite result loop, and a valid static first frame for `prefers-reduced-motion`. Drill icons must be authored/exported and reviewed at native 16×16, remain paired with drill names, and never rely on browser reduction from a 32×32 source.

## Palette, alpha, and room QA

- Runtime visible pixels use only the 15 token colors, including `night` (`#18243D`), unless a reviewed exception is recorded.
- Transparent assets are RGBA with fully transparent corners and no key-color fringe; material/background assets declared opaque contain no alpha-dependent pixels.
- Dimensions match the manifest exactly. No runtime crop, fractional scaling, smoothing, blur, or source-sheet import is allowed.
- Separated room plates reconstruct the exact 312×158 stage at logical canvas `(4,36)` in the documented z bands without seams, duplicated furniture, baked-in pet/UI, or occluded hit targets.
- Test at logical scale 1 and integer 2×/3×. Record the exact build and distinguish browser/development evidence from packaged Windows/macOS evidence.
- Icons never replace accessible text. State, selection, warning, and low/critical condition information must remain available through text/semantics and not color or motion alone.

## Commit and acceptance gates

Use one dedicated asset-family commit after each accepted job or tightly coupled sheet/extraction set. Include the generated source, extracted runtime files, prompt record, validation evidence, and manifest status update together. Use OMC trailers including `Constraint`, `Confidence`, `Scope-risk`, and any `Not-tested` packaged-platform gap. Do not mix frontend behavior changes into an asset-generation commit.

An asset moves from `placeholder` only when:

1. The exact path exists and dimensions/format/alpha match the manifest.
2. The prompt and authoritative reference roles are recorded.
3. Automated palette, alpha, dimension, frame-grid, and edge checks pass.
4. A separate visual review accepts human identity, style match, layer purity, anchor alignment, and integer-scale readability.
5. For modular families, the compatibility matrix passes—not just an isolated contact sheet.
6. The consuming frontend has a safe fallback and accessible text/icon behavior.

Packaged-platform visual acceptance remains separate. No generated asset commit may claim Windows/macOS packaged evidence without a checksummed artifact and platform-specific QA record.
