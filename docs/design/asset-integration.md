# Pixel Asset Integration Guide

## Runtime boundary

`src/app/assets.ts` is the frontend's single asset-import and sprite-selection boundary. React components import named collections and selectors from that module instead of constructing asset paths or importing source sheets. `docs/design/asset-manifest.json` remains the canonical inventory and records both delivered prototype collections and missing production layers.

Do not import files under `character/sheets/`, `ui/source/`, `ui/previews/`, `materials/source/`, or `materials/previews/` into application code. Those are generation and review artifacts.

## Current application mapping

### Character state

| Application state | Runtime sprite |
|---|---|
| Idle/default fallback | `character/poses/idle-front.png` |
| Home jersey selected | `character/variants/home.png` |
| Away jersey selected | `character/variants/away.png` |
| Bullpen Pitching | `character/actions/pitching-follow-through.png` |
| Tee Batting | `character/actions/batting-contact.png` |
| Fungo Drill | `character/actions/fielding-ground-ball.png` |
| Conditioning or unknown training fallback | `character/actions/sprinting.png` |
| Play | `character/actions/fielding-ground-ball.png` |
| Rest | `character/actions/sleeping.png` |
| Result ready | `character/actions/victory.png` |

The 64×64 files are rendered at their native frame size. The action files remain 96×96 so bats, balls, gloves, and wider poses are not cropped. `getCharacterSprite` exposes a privacy-safe asset ID and plain-language state description for the semantic preview label.

Only the home/away jersey selection changes the current whole-character preview. Body preset, body type, color, hair, face, eyes, lips, cap, and handheld choices are still saved and named in the UI, but cannot be shown independently until composable assets exist. The Setup and Costume previews must retain the visible coverage note; do not imply that a saved option is already represented in the sprite.

### UI and room

- `ACTION_ICONS` supplies the five labelled action buttons.
- `CONDITION_ICONS` supplies Health, Mood, and Energy; the semantic `progressbar` and visible label/value remain authoritative.
- `ABILITY_ICONS` supplies the two labelled five-stat entry points.
- `STATE_ICONS` supplies active, result, recovery, and warning cues. Text remains required for every state.
- `DECOR_ICONS` supplies non-interactive clubhouse details and is hidden from assistive technology.
- `MATERIAL_ASSETS` assigns the six 32×32 tiles to CSS custom properties for wall, floor, rug, locker, furniture, and paper surfaces.

The checked-in retry and settings icons are valid inventory assets but are not currently imported by `src/app/assets.ts`. Add them only with a real labelled control/state; do not display them as decorative promises.

## Accessible text and icon rule

Functional icons are supplementary. Every action retains visible text, keyboard behavior, focus indication, and any disabled reason. Status icons remain beside explicit words such as “Active,” “Result ready,” or “Recovery.” Condition icons use empty `alt` text because Health/Mood/Energy labels, values, levels, and progressbar semantics already provide the information.

Room decor is `aria-hidden`. The pet image also uses empty `alt` text inside a labelled `figure`; the figure's label combines the saved appearance summary with the current pose/activity description. Never expose filenames or local filesystem paths to assistive technology or error copy.

Do not use image hue, opacity, animation, or an icon silhouette as the only signal for selected, disabled, low/critical, active, pending, result, or recovery state.

## Integer dimensions and rendering

- Logical canvas: exactly 320×288; room stage: 312×158 within the documented safe inset.
- Character idle/variant/pose assets: 64×64. Current action assets: 96×96.
- UI and decor icons: 32×32 source images, sized only at integer logical-pixel dimensions.
- Materials: opaque 32×32 tiles repeated from integer-aligned CSS regions.
- Set `image-rendering: pixelated`; never use fractional sprite scaling, subpixel translation, smoothing, blur, or runtime crops from a source sheet.
- Scale the complete 320×288 canvas by a whole number. Keep sprites at native logical size inside the canvas so they inherit that same whole-number scale exactly once.

Material repetition is intentionally visible at handheld-game scale. Break broad surfaces with room geometry and decor, but do not stretch a tile or add filtered gradients over it.

## Fallback behavior

`character/poses/idle-front.png` is the visible whole-character fallback; `character/silhouettes/front-idle.png` is the manifest's privacy-safe missing-art silhouette. Which fallback is appropriate depends on whether the failure is an unsupported appearance combination or an asset load failure:

- Unsupported but valid appearance choice: show `idle-front.png`, retain the saved IDs, and show the coverage note.
- Missing/broken required runtime image: show the bounded silhouette at the same logical anchor and report only its stable diagnostic asset ID.
- Unknown training definition: use `actions/sprinting.png` and a semantic “training” description; domain text remains authoritative.
- Missing icon: keep the visible button/status label and layout; never remove the control or its explanation because an image failed.

The app must remain operable without decorative images. Preloading may avoid visual swaps, but asset loading never blocks state semantics or durable-save behavior.

## Current limitations

- Expressions and costume variants are complete characters, not layer overlays.
- Only home/away jersey selection has a current visual mapping; the other saved appearance categories need the modular files listed in the manifest.
- Action sprites are static key poses, not frame-by-frame animation cycles.
- No separated room background/decor/furniture/foreground plates exist; the room is assembled from CSS geometry, accepted icons, and material tiles.
- Dedicated 16×16 drill catalog icons and manifest-defined state-effect strips do not exist.
- The `K` monogram is concept artwork pending a final identity decision.
- Current source-level paths and format checks are not packaged-platform visual evidence. See `../testing/README.md`.

The production path for these gaps is defined in `missing-asset-generation-plan.md`.
