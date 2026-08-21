# Kbogochi Pets — Pixel UI Tokens

## Status

- **Version:** 1.1
- **Grid:** 1 logical pixel; all layout/sprite coordinates are integers
- **Style:** affectionate colorful clubhouse, clean dark outlines, warm materials, baseball accents

Use the named tokens, not one-off colors. Palette names describe role, not a game-rule state; condition values and rewards come from product data.

## Palette

| Token | Hex | Use |
|---|---|---|
| `ink` | `#20233B` | Primary outline, text, 1 px separators |
| `ink-soft` | `#4A526D` | Secondary text, inactive detail |
| `paper` | `#FFF6D5` | Modal/page surface, light text on dark accents |
| `cream` | `#F4DFB3` | Warm UI fill, wood highlight |
| `navy` | `#2F4C8A` | Primary button/jersey accent |
| `sky` | `#6EB6E9` | Focus fill, window/daylight |
| `teal` | `#42A99C` | Health/status family; never sole state indicator |
| `grass` | `#70B45A` | Field/rug/positive decorative accent |
| `sun` | `#FFC95A` | Selected highlight, trophies, energetic accent |
| `orange` | `#F28B4B` | Active/activity accent |
| `coral` | `#E96168` | Alert/error accent |
| `plum` | `#8D6AAE` | Mood/secondary accent |
| `wood` | `#B96E46` | Furniture midtone |
| `wood-dark` | `#754534` | Furniture shadow |
| `night` | `#18243D` | Letterbox, modal scrim base |

### Refined character-only shades

Refined-character-v2 extends the palette only inside pet appearance PNGs and
their review composites. These are asset-material shades, not semantic frontend
tokens; UI components must continue using the base table above.

| Token | Hex | Use |
|---|---|---|
| `skin-light` | `#FFDDA6` | Human head, ears, arms, and legs |
| `skin-mid` | `#F5B068` | Warm skin modeling |
| `skin-shadow` | `#D87945` | Deep skin accent |
| `navy-light` | `#4C72B1` | Cap, uniform, and shoe highlight |
| `navy-shadow` | `#25396A` | Cap, uniform, and shoe shadow |
| `cream-shadow` | `#D8C08B` | Uniform and underlayer depth |
| `wood-light` | `#D07B39` | Hair and glove highlight |
| `eye-highlight` | `#FFFFFF` | Eye glint only |

## Typography and borders

| Token | Value | Rule |
|---|---|---|
| `font-pixel-display` | bundled bitmap/pixel font, 5 px | Titles and action labels only; uppercase labels may be shortened visually but full accessible name remains. |
| `font-ui` | system pixel-friendly sans/bitmap fallback, 8 px / 10 px | Body, values, error/recovery copy; never rasterize text into art. |
| `outline` | 1 px `ink` | Required around buttons, pet silhouette, and light-on-light layers. |
| `shadow` | 1 px `(1, 1)` `ink-soft` | Text and raised control separation; no blur. |
| `focus-ring` | 2 px `sky` + 1 px `ink` | Keyboard focus; exterior ring may sit over adjacent decorative pixels. |
| `radius` | 0 px | Square pixel corners throughout prototype. |

## Interaction tokens

| State | Fill / mark | Non-color signal |
|---|---|---|
| Default | `paper`/`cream` with `ink` outline | Clear text label |
| Hover | `sun` edge highlight | Pointer cursor / raised 1 px visual offset only |
| Focus | unchanged or `sky` fill | Required `focus-ring` |
| Selected | `navy` fill, `paper` text | Check pixel + `Selected` accessible state |
| Active timed | `orange` badge | Clock icon + “Active” text |
| Disabled | `cream` at reduced contrast but still readable | Stable reason text in local status region |
| Pending result | `plum`/`sun` badge | Dialog title “Result ready”; mutation-block explanation |
| Error / recovery | `coral` accent | Explicit status title and retry/destructive-action wording |

## Pixel art and animation rules

- Source PNG assets are indexed/RGBA with transparent backgrounds, designed on the declared native dimensions in the manifest. Never scale an individual sprite fractionally.
- Current extracted character and UI prototype PNGs are RGBA; material tiles are opaque RGB. Source sheets/contact sheets/previews are review artifacts and must not be imported by runtime UI.
- `image-rendering: pixelated` is required, with browser fallback validated by QA. CSS blur, gradients, opacity-only affordances, anti-aliased vector icons, and subpixel translations are prohibited inside the logical canvas.
- Pet and room use 1 px dark outlines with controlled hard-edged material shades. Refined pet assets may use the character-only extension above; room and UI remain on the base vocabulary. Do not add a second unrelated palette per costume.
- Decorative loops: idle pet 2 frames at 500 ms/frame; active cue 2 frames at 400 ms/frame; one-shot completion sparkle 3 frames at 120 ms/frame. Do not loop a completion celebration indefinitely.
- The current character action/pose files are single presentation frames. Until real cycles exist, use static state changes (or integer CSS translation that respects reduced motion) rather than inventing frames from source-sheet crops at runtime.
- Reduced motion uses the first/static frame. Animation never communicates timer completion, availability, validation, or an unacknowledged receipt by itself.

## Layer and z-index bands

| Band | z-index | Contents |
|---|---:|---|
| `room-background` | 0–9 | Wall, floor, window, rug |
| `room-decor` | 10–19 | Posters, shelf, baseball gear |
| `room-furniture` | 20–29 | Desk, locker, chair |
| `pet-shadow` | 30 | Shadow only |
| `pet-base` | 40–49 | Body preset/type/color |
| `pet-features` | 50–59 | Face, eyes, lips, hair |
| `pet-costume` | 60–69 | Jersey, cap, handheld accessory |
| `room-effects` | 70–79 | Idle/active/result visual effects |
| `room-foreground` | 80–89 | Foreground plants/bench edge; never cover hit targets |
| `ui` | 100–199 | Rails, footer, tooltips, focus ring |
| `modal` | 200–299 | Scrim and dialog |

## Future-theme contract

A future theme may replace room-background/decor/furniture/foreground palettes and assets only if it preserves the stage bounds, pet composition box, z-index bands, logical anchors, action/footer UI tokens, and readable pet contrast. Theme furniture occupies named `leftWall`, `rightWall`, `backWall`, `floor`, and `foreground` slots; it may not introduce an alternate pet layer order or hide the action rail.
