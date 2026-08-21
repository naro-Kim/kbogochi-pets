# Appearance Refined Style v2 — Generation and Acceptance Record

## Scope and status

This record supersedes the visual treatment of the earlier Phase A body, feature, hair, and costume exports without changing their stable manifest IDs, 64×64 canvases, anchors, or compact-only selection model. The repaint uses four built-in ImageGen source families, local chroma-key removal, and one deterministic extractor. No CLI/API fallback, native-transparency model, or runtime generative step was used.

The refined static asset verdict is **PASS, 92/100** and the accepted repaint is commit `33b14ae`. Exhaustive composition also passes 1,728/1,728 selections with 1,728 unique hashes and zero indistinguishable option pairs in every variable family. The integrated appearance workflow is accepted at source/browser level in [Appearance UI verification](../../testing/appearance-ui-source-browser-verification.md).

## Authoritative reference roles

| Reference | Role |
|---|---|
| [Pixel-game style sheet](../concepts/pixel-game-style-sheet-v1.png) | Primary pixel clusters, compact human proportions, warm shading, facial readability, uniform grammar, and line weight |
| [Corrected room concept](../concepts/pixel-game-room-concept-v2.png) | Human identity and in-room scale; rejects animal anatomy and elongated body geometry |
| [Idle whole-character prototype](../../../src/assets/pixel/character/poses/idle-front.png) | 64×64 baseline and compact silhouette envelope only; not an edit target or layer source |
| [Previous base composites](../../../src/assets/pixel/pet/previews/base/appearance-base-composites-4x.png) | Registration reference for face center, baseline, and layer separation |
| [Previous style composite](../../../src/assets/pixel/pet/previews/style/style-composite-preview.png) | Input inventory and cap/hair/accessory compatibility reference; visual finish was the repaint target |
| [Design tokens](../tokens.md) | Original 15-color UI/environment vocabulary retained beneath the character-only shade extension |

## Generated source inventory

| Family | Built-in chroma source | Key-removed intermediate | Grid contract |
|---|---|---|---|
| Compact body presets | `src/assets/pixel/pet/source/refined/body-atlas-chroma-v2.png` | `src/assets/pixel/pet/source/refined/body-atlas-transparent-v2.png` | 2 columns: rookie, veteran |
| Face, eyes, and lips | `src/assets/pixel/pet/source/refined/features-atlas-chroma-v2.png` | `src/assets/pixel/pet/source/refined/features-atlas-transparent-v2.png` | strict 3×3 feature grid |
| Hair | `src/assets/pixel/pet/source/refined/hair-atlas-chroma-v3.png` | `src/assets/pixel/pet/source/refined/hair-atlas-transparent-v3.png` | 3 columns: short side-part, curly crop, ponytail |
| Uniform and equipment | `src/assets/pixel/pet/source/refined/costume-atlas-chroma-v2.png` | `src/assets/pixel/pet/source/refined/costume-atlas-transparent-v2.png` | 5 columns: home, away, cap, glove, ball |

## Built-in ImageGen prompt families

The following are the normalized production prompts used for the four source families. Each call treated the style sheet and corrected room concept as references, not edit targets, and requested a perfectly flat magenta removal background.

### R01 — compact body presets

```text
Use case: stylized-concept
Asset type: Kbogochi refined modular body source atlas
Input images: Image 1 authoritative pixel-game style and compact character reference; Image 2 corrected human in-room identity reference; Image 3 accepted 64×64 baseline envelope reference.
Primary request: Create exactly two front-facing HUMAN chibi baseball-player base bodies in a strict two-column atlas: rookie, then veteran. Both have a very large round human head, visible human ears, short torso, short arms and legs, human hands, cream underlayer, belt, shorts, and navy shoes. Veteran may be slightly broader, never taller or elongated. Leave the face blank.
Style/medium: polished late-1990s handheld pixel art, deliberate square clusters, dark one-pixel-equivalent contour, warm three-step skin shading, hard edges, no blur or antialiasing.
Composition: identical face center and feet baseline; generous cell padding; no crop or overlap.
Backdrop: perfectly flat solid #FF00FF chroma key with no texture, shadow, lighting variation, floor, or frame.
Constraints: body only; no eyes, brows, cheeks, mouth, hair, cap, jersey, logo, equipment, room object, animal anatomy, muzzle, paws, fur, mascot head, tall body, text, or watermark.
```

### R02 — face, eyes, and lips

```text
Use case: stylized-concept
Asset type: Kbogochi refined modular facial-feature atlas
Input images: Image 1 authoritative style sheet facial examples; Image 2 corrected clearly human character reference; Image 3 accepted blank compact body registration reference.
Primary request: Create a strict 3×3 atlas of isolated front-view feature groups. Required cells are cheerful brows/cheeks, calm brows/cheeks, round eye pair, keen eye pair, tiny smile, and neutral mouth. Keep unused cells empty. Preserve one shared eye line, face center, and mouth line.
Style/medium: crisp handheld pixel clusters, readable dark pupils with tiny white highlights, warm coral/orange cheek accents, hard edges, no gradients or fuzzy detail.
Backdrop: perfectly flat solid #FF00FF chroma key with no texture, grid lines, labels, lighting variation, or shadows.
Constraints: feature pixels only; no head or skin fill, hair, ears, body, clothing, cap, equipment, animal muzzle or whiskers, captions, cell borders, or watermark.
```

### R03 — cap-compatible hair

```text
Use case: stylized-concept
Asset type: Kbogochi refined modular hair atlas
Input images: Image 1 authoritative style and human identity reference; Image 2 accepted cap silhouette and prior cap-on compatibility evidence; Image 3 compact blank-head registration reference.
Primary request: Create exactly three isolated human hairstyles in a strict equal-width horizontal atlas: asymmetric short side-part, clearly clustered curly crop, and low right-side ponytail. Preserve unmistakably different silhouettes with the cap layered above; keep the central eyes and mouth area open.
Style/medium: polished warm-brown pixel hair with dark outline, shadow, midtone, and copper highlight clusters; no blur, antialiasing, gradients, or semi-transparent painted detail.
Backdrop: perfectly flat solid #FF00FF chroma key with no texture, shadow, floor, frame, dividers, or lighting variation.
Constraints: hair only; no cap, head, face, skin, ears, body, uniform, equipment, label, or watermark. Do not use tall body geometry.
```

### R04 — uniform and equipment

```text
Use case: stylized-concept
Asset type: Kbogochi refined modular costume and equipment atlas
Input images: Image 1 authoritative style sheet uniform/equipment examples; Image 2 corrected in-room human player reference; Image 3 accepted compact body, hand, collar, cap, and baseline registration reference.
Primary request: Create exactly five isolated cells in one horizontal atlas: cream home uniform, cool-gray away uniform, navy-and-cream K baseball cap with coral brim, brown fielding glove, and white baseball with coral stitches. Garments use identical collar, sleeve, belt, pants, and shoe registration; equipment aligns with the right hand.
Style/medium: polished handheld pixel art with bold readable silhouettes, hard two- or three-step material shading, square clusters, dark outline, no blur or antialiasing.
Backdrop: perfectly flat solid #FF00FF chroma key with no texture, shadows, floor, frame, dividers, or lighting variation.
Constraints: declared clothing or object pixels only; no head, face, hair, skin, hand, arm, room object, caption, border, extra accessory, or watermark.
```

## Chroma-key processing

The built-in results used near-magenta borders rather than byte-exact `#FF00FF`, so border sampling was required. The installed ImageGen helper produced the four transparent intermediates:

```sh
python "${CODEX_HOME:-$HOME/.codex}/skills/.system/imagegen/scripts/remove_chroma_key.py" \
  --input <family-atlas-chroma.png> \
  --out <family-atlas-transparent.png> \
  --auto-key border \
  --soft-matte \
  --transparent-threshold 12 \
  --opaque-threshold 220 \
  --despill
```

The intermediates intentionally retain soft source-edge alpha. The deterministic extractor accepts source pixels at alpha 96 or higher, emits only alpha 0 or 255, and therefore prevents partial-alpha runtime pixels or magenta fringe.

## Deterministic extraction and palette

`src/assets/pixel/pet/source/refined/extract-refined-layers.swift` owns fixed-grid selection, visible-bound crops, nearest-neighbor reduction, exact 64×64 placement, palette quantization, protected face-window cleanup, feature/cap pixel reinforcement, deterministic body-color derivatives, review sheets, and runtime validation.

```sh
swift \
  -sdk /Library/Developer/CommandLineTools/SDKs/MacOSX14.5.sdk \
  -module-cache-path /tmp/kbogochi-refined-swift-cache \
  src/assets/pixel/pet/source/refined/extract-refined-layers.swift
```

The refined character vocabulary retains all 15 UI/environment tokens and adds eight character-only shades:

| Token | RGB | Scope |
|---|---|---|
| `skin-light` | `#FFDDA6` | head, ears, arms, legs |
| `skin-mid` | `#F5B068` | warm skin modeling |
| `skin-shadow` | `#D87945` | deepest skin accent |
| `navy-light` | `#4C72B1` | cap, uniform, shoe highlight |
| `navy-shadow` | `#25396A` | cap, uniform, shoe shadow |
| `cream-shadow` | `#D8C08B` | uniform and underlayer depth |
| `wood-light` | `#D07B39` | hair and glove highlight |
| `eye-highlight` | `#FFFFFF` | eye glint only |

These shades are valid only for character appearance and its review composites. They do not replace frontend semantic tokens or authorize arbitrary UI colors.

## Evidence and final verdict

- [All refined runtime layers](../../../src/assets/pixel/pet/previews/refined-all-layers-contact-sheet.png) — 512×512 checker contact sheet; SHA-256 `bbe4f755f3e3ecfae45b853a236cc9c4092f5a567bf9b13ba4bde1c0d74f62b8`.
- [Refined representative composites](../../../src/assets/pixel/pet/previews/refined-style-composites-4x.png) — 768×512 nearest-neighbor 4× sheet; SHA-256 `c598c870d8caea03a460065c6d6f23329effeeb0ea115ffa5e3463b632cbd9a2`.
- [Exhaustive QA evidence](./appearance-phase-a-qa.md) and `src/assets/pixel/pet/previews/phase-a/phase-a-exhaustive-summary.json` — 1,728/1,728, 216/216 pairwise values, 28 rows, zero failures, and aggregate `030447162d8df36b9c7fc7b4e4f5a7f8384b3a6fe3f8f7b41a6f8ab21c9328f7`.

The final visual-verdict record is:

```json
{
  "schemaVersion": 1,
  "reviewId": "appearance-refined-style-v2",
  "verdict": "PASS",
  "score": 92,
  "reference": "docs/design/concepts/pixel-game-style-sheet-v1.png",
  "candidate": "src/assets/pixel/pet/previews/refined-style-composites-4x.png",
  "layerEvidence": "src/assets/pixel/pet/previews/refined-all-layers-contact-sheet.png",
  "exhaustiveEvidence": "src/assets/pixel/pet/previews/phase-a/phase-a-exhaustive-summary.json",
  "scope": "static refined character assets and composites",
  "uiAcceptance": "accepted-source-browser-verified"
}
```

## Limitations and handoff

- The refined set covers front-idle modular appearance. Active training, play, rest, and result presentation still use accepted 96×96 whole-character sprites.
- Decode failure, unknown ID, or any missing required modular layer uses the bounded silhouette atomically; partial layer mixtures are forbidden.
- First-launch Setup, review, idle Room, and Costume use the modular renderer, the old appearance coverage note is removed, and exact-native scrolling/pinned-action geometry is accepted at source/browser level.
- Packaged Windows/macOS, screen-reader workflows, and real image-decode failures remain unverified.
- The four source atlases are generation evidence, not runtime imports. Runtime consumes only extracted native-size layers and six explicitly mapped derivatives.
- The tiny cap/jersey `K` may still receive manual single-pixel cleanup; that does not reopen the accepted silhouette, identity, or palette contract unless runtime pixels change.
