# Pixel Asset Integration Guide

## Runtime boundary

`src/app/assets.ts` is the frontend's single asset-import and sprite-selection boundary. React components import named collections and selectors from that module instead of constructing asset paths or importing source sheets. `docs/design/asset-manifest.json` remains the canonical inventory and records accepted Phase A prototype layers, exact body-color derivatives, delivered whole-character fallbacks, and remaining production placeholders.

Do not import files under `character/sheets/`, `ui/source/`, `ui/previews/`, `ui/runtime-16/previews/`, `materials/source/`, or `materials/previews/` into application code. Those are generation and review artifacts.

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

Only the home/away jersey selection changes the current whole-character application preview. The modular body, color, hair, face, eyes, lips, cap, and handheld assets now exist and passed static Phase A QA, but they are not yet wired into the frontend selector. `bodyTypeId` is fixed to `body.type-compact`; the first-launch UI may hide this one-option control, but setup defaults, saved state, accessible appearance summaries, and composition must still use the compact ID. Compact geometry is baked into each body preset, so this ID intentionally renders no separate overlay. Until modular integration and persistence/context tests pass, Setup and Costume previews retain the visible coverage note and whole-character fallback.

`body.type-tall` is a deprecated, non-selectable save-compatibility ID with no accepted visual promise. Normalize it to `body.type-compact` before any asset lookup, show the compact result in Setup, Room, and Costume, and persist compact on the next safe save. Never import or render `pet/body/type-tall.png`; its committed bytes are historical only. Unknown future body-type IDs continue through the normal missing/unsupported fallback path rather than being treated as tall.

### Accepted Phase A lookup

The manifest's `bodyColorDerivativeLookup` is the only body-color path registry. Resolve the exact `(bodyPresetId, colorId)` tuple against its nested keys:

| Body preset | Sunset | Sky | Field |
|---|---|---|---|
| `body.preset-rookie` | `src/assets/pixel/pet/body/derived/rookie-sunset.png` | `src/assets/pixel/pet/body/derived/rookie-sky.png` | `src/assets/pixel/pet/body/derived/rookie-field.png` |
| `body.preset-veteran` | `src/assets/pixel/pet/body/derived/veteran-sunset.png` | `src/assets/pixel/pet/body/derived/veteran-sky.png` | `src/assets/pixel/pet/body/derived/veteran-field.png` |

The canonical source and theme map is `src/assets/pixel/pet/source/base/palette-contract.json` version 1. Runtime imports the manifest's six declared derivative paths; it must not construct a path by trimming ID prefixes, changing case, interpolating names, or applying a CSS/canvas color filter. A missing tuple or missing derivative fails the complete composite atomically to `pet.fallback-silhouette`.

Static asset QA passed 1,728/1,728 legal combinations, 216/216 pairwise values, and 28 reviewed visual rows. The accepted aggregate composite SHA-256 is `e7903f0f19b29aac3ce467bb228dda94fdec9ab9dac5d6cd38c91282ed714f64`; evidence is in [Appearance Phase A QA](./asset-prompts/appearance-phase-a-qa.md). This proves asset composition, not frontend persistence or packaged UI behavior.

### UI and room

- `ACTION_ICONS` supplies the five labelled action buttons from `ui/runtime-16/actions/`.
- `CONDITION_ICONS` supplies Health, Mood, and Energy from `ui/runtime-16/status/`; the semantic `progressbar` and visible label/value remain authoritative.
- `ABILITY_ICONS` supplies the two labelled five-stat entry points from `ui/runtime-16/ability/`.
- `STATE_ICONS` supplies active, result, recovery, and warning cues from `ui/runtime-16/state/`. Text remains required for every state.
- `DECOR_ICONS` supplies non-interactive clubhouse details from the native 32×32 `ui/decor/` files and is hidden from assistive technology.
- `MATERIAL_ASSETS` assigns the six 32×32 tiles to CSS custom properties for wall, floor, rug, locker, furniture, and paper surfaces.

The checked-in 32×32 retry and settings icons are valid inventory assets but are not currently imported by `src/app/assets.ts`; retry consequently has no 16×16 derivative. Add either only with a real labelled control/state, and create/validate a runtime derivative first if retry enters a compact control.

## Accessible text and icon rule

Functional icons are supplementary. Every action retains visible text, keyboard behavior, focus indication, and any disabled reason. Status icons remain beside explicit words such as “Active,” “Result ready,” or “Recovery.” Condition icons use empty `alt` text because Health/Mood/Energy labels, values, levels, and progressbar semantics already provide the information.

Room decor is `aria-hidden`. The pet image also uses empty `alt` text inside a labelled `figure`; the figure's label combines the saved appearance summary with the current pose/activity description. Never expose filenames or local filesystem paths to assistive technology or error copy.

Do not use image hue, opacity, animation, or an icon silhouette as the only signal for selected, disabled, low/critical, active, pending, result, or recovery state.

## Integer dimensions and rendering

- Logical canvas: exactly 320×288. The room plates are exactly 312×158 and mount at canvas `(4,36)` within the documented safe inset; they do not include side bleed.
- Character idle/variant/pose assets: 64×64. Current action assets: 96×96.
- Functional action, condition, ability, and state icons: native 16×16 files from `ui/runtime-16/`; the browser must not downscale their 32×32 sources.
- Decorative room icons: native 32×32 files from `ui/decor/`; keep them at integer logical dimensions.
- Materials: opaque 32×32 tiles repeated from integer-aligned CSS regions.
- Set `image-rendering: pixelated`; never use fractional sprite scaling, subpixel translation, smoothing, blur, or runtime crops from a source sheet.
- Scale the complete 320×288 canvas by a whole number. Keep sprites at native logical size inside the canvas so they inherit that same whole-number scale exactly once.

Material repetition is intentionally visible at handheld-game scale. Break broad surfaces with room geometry and decor, but do not stretch a tile or add filtered gradients over it.

Every character-facing surface must preserve the compact human chibi silhouette established by the style sheet: large head, short torso, and short limbs. A body preset, costume, action, effect, or animation must not elongate the body. This proportion rule applies both to modular composition and whole-character fallbacks.

## Fallback behavior

`character/poses/idle-front.png` is the visible whole-character fallback; `character/silhouettes/front-idle.png` is the manifest's privacy-safe missing-art silhouette. Which fallback is appropriate depends on whether the failure is an unsupported appearance combination or an asset load failure:

- Unsupported but valid appearance choice: show `idle-front.png`, retain the saved IDs, and show the coverage note.
- Missing/broken required runtime image: show the bounded silhouette at the same logical anchor and report only its stable diagnostic asset ID.
- The single recognized legacy body type, `body.type-tall`, normalizes to compact before lookup. Any other unknown body type or appearance ID fails closed to the bounded silhouette; do not coerce it to the first option or infer a filename.
- Unknown training definition: use `actions/sprinting.png` and a semantic “training” description; domain text remains authoritative.
- Missing icon: keep the visible button/status label and layout; never remove the control or its explanation because an image failed.

The app must remain operable without decorative images. Preloading may avoid visual swaps, but asset loading never blocks state semantics or durable-save behavior.

## Current limitations

- Expressions and costume variants are complete characters, not layer overlays.
- Only home/away jersey selection has a current application mapping. Accepted modular Phase A files and exact body-color derivatives still need frontend composition, context, persistence/reload, and fallback integration. Compact is the only supported body type and is implicit in body preset geometry.
- Phase A static asset/QA gates passed. The whole-character fallback and appearance coverage note remain required until the modular renderer is the default in Setup, Room, and Costume and the integration gate passes.
- Action sprites are static key poses, not frame-by-frame animation cycles.
- No separated room background/decor/furniture/foreground plates exist; the room is assembled from CSS geometry, accepted icons, and material tiles.
- Dedicated 16×16 drill catalog icons and manifest-defined state-effect strips do not exist.
- The `K` monogram is concept artwork pending a final identity decision.
- Current source-level paths and format checks are not packaged-platform visual evidence. See `../testing/README.md`.

The production path for these gaps is defined in `missing-asset-generation-plan.md`.
