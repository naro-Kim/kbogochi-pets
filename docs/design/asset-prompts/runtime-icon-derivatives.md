# Kbogochi 16 px Runtime Icon Derivatives

## Status and use

- **Version:** 1.0
- **Owner:** Pixel Runtime Asset Preparer
- **Source:** accepted 32 × 32 UI icons documented in `environment-assets.md`
- **Runtime format:** 16 × 16 RGBA PNG
- **Intended placement:** functional icons inside 24 px controls, compact status rows, and ability rows
- **Rendering:** draw at 16 logical pixels with `image-rendering: pixelated`; do not ask the browser to reduce a 32 px source

Room decor remains at its native 32 × 32 size and is intentionally excluded. `state/retry.png` is also excluded because the current `src/app/assets.ts` does not expose it.

## Deterministic reduction

Each output is a direct 2:1 nearest-neighbor reduction of its accepted 32 × 32 source. For every destination pixel `(x, y)`, the exporter copies the source pixel at `(2x + 1, 2y + 1)`. No interpolation, antialiasing, recoloring, alpha smoothing, ImageGen pass, or browser scaling is involved.

## Source to derivative index

| Runtime role | 32 px source under `src/assets/pixel/ui/` | 16 px derivative under `src/assets/pixel/ui/runtime-16/` |
|---|---|---|
| Train | `actions/train.png` | `actions/train.png` |
| Eat | `actions/eat.png` | `actions/eat.png` |
| Play | `actions/play.png` | `actions/play.png` |
| Rest | `actions/rest.png` | `actions/rest.png` |
| Costume | `actions/costume.png` | `actions/costume.png` |
| Health | `status/health.png` | `status/health.png` |
| Mood | `status/mood.png` | `status/mood.png` |
| Energy | `status/energy.png` | `status/energy.png` |
| Pitching | `ability/pitching.png` | `ability/pitching.png` |
| Position | `ability/position.png` | `ability/position.png` |
| Active timer | `state/active-clock.png` | `state/active-clock.png` |
| Result ready | `state/result-ready.png` | `state/result-ready.png` |
| Recovery | `state/recovery.png` | `state/recovery.png` |
| Warning | `state/warning.png` | `state/warning.png` |

The ordered visual review sheet is `src/assets/pixel/ui/runtime-16/previews/runtime-icons-contact-sheet.png`. It follows the table order, left to right across two rows.

## Validation evidence

- 14 of 14 runtime icons are exactly 16 × 16, non-interlaced, 8-bit RGBA PNGs.
- All alpha values are binary (`0` or `255`); all four corners remain transparent.
- Every visible pixel is one of the 14 approved clubhouse token colors.
- Every output contains both transparent and opaque pixels; opaque coverage ranges from 81 to 162 pixels.
- The contact sheet was inspected at nearest-neighbor 4× scale. All silhouettes remain recognizable, including the small pitching motion marks and result-ready sparkles.

These are deterministic runtime derivatives, not new authored assets. Any future change to an accepted 32 px icon requires regenerating and revalidating its corresponding 16 px derivative.
