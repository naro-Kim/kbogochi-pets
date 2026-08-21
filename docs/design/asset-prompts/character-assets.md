# Kbogochi character asset set

Production-oriented raster character assets generated with the built-in ImageGen workflow from these authoritative references:

- `docs/design/concepts/pixel-game-style-sheet-v1.png`
- `docs/design/concepts/pixel-game-room-concept-v2.png`

The identity lock is intentionally strict: every exposed character is a human chibi baseball player with peach skin, visible human ears, brown side-parted hair, humanoid hands/arms/legs, and navy shoes. Animal-themed costumes are clothing only. Muzzles, paws, fur, animal ears on the body, mascot heads, and blob proportions are prohibited.

## Asset index

| Group | Sheet | Extracted assets | Logical size |
| --- | --- | ---: | ---: |
| Silhouettes | `src/assets/pixel/character/sheets/silhouettes.png` | `silhouettes/{front-idle,left-profile,right-profile,rear,batting,pitching}.png` | 64×64 |
| Full-color poses | `src/assets/pixel/character/sheets/poses.png` | `poses/{idle-front,walk-left,rear-stand,batting-stance,pitching-windup,fielding-crouch}.png` | 64×64 |
| Expressions | `src/assets/pixel/character/sheets/expressions.png` | `expressions/{cheerful,calm,excited,focused,surprised,tired,sad,content}.png` | 64×64 |
| Uniforms and costumes | `src/assets/pixel/character/sheets/costumes.png` | `variants/{home,away,alternate,training-teal,practice-orange,bear,lion,dinosaur}.png` | 64×64 |
| Baseball/care actions | `src/assets/pixel/character/sheets/actions.png` | `actions/{batting-contact,pitching-follow-through,fielding-ground-ball,sprinting,victory,sleeping}.png` | 96×96 |

The five source sheets preserve the generated detail. The 34 extracted sprites are transparent, square, nearest-neighbor reductions intended for direct frontend prototyping. Action sprites use 96×96 because bat and motion silhouettes require a wider safe area.

## Final prompt set

All prompts used `stylized-concept` and the two references above. The following shared block was applied to the first four sheets:

```text
Use case: stylized-concept
Asset type: production-ready pixel-game character sprite sheet for Kbogochi
Input images: Image 1 is the authoritative character/style reference; Image 2 is the authoritative corrected in-room character proportion and palette reference.
Style/medium: crisp late-1990s handheld pixel art, deliberately placed square pixels, 1-pixel-equivalent dark navy outline, 2-step hard-edged shading, no antialiasing, no gradients.
Character lock: the exact same young HUMAN chibi baseball player in every cell; peach human skin; clearly visible human ears; brown side-parted hair under a navy-and-cream baseball cap with red brim; large dark oval human eyes; small nose and mouth; humanoid hands, arms, legs, and navy shoes; compact body with a head approximately half total height. White home uniform with navy trim and small K. Never an animal, mascot, plush toy, blob, or round animal head.
Backdrop: perfectly flat solid #FF00FF chroma-key background for background removal. The entire background must be one uniform color with no shadows, texture, border, labels, frame, floor plane, or lighting variation. Do not use #FF00FF in any sprite.
Composition: orthographic sprite-sheet grid, equal cells, generous clear padding, no overlap, all feet share one baseline in each row.
Constraints: no text except the tiny uniform/cap K; no captions, dividers, watermark, cast shadows, contact shadows, reflections, fuzzy pixels, partial figures, or cropped sprites.
```

Sheet-specific requests:

```text
SILHOUETTES: Create a 2-by-3 sheet of six SOLID SILHOUETTE sprites of the locked human player: front idle, left profile, right profile, rear view, batting wind-up, and pitching wind-up. Every silhouette is filled only with very dark navy while retaining unmistakably human proportions, cap brim, arms, legs, and baseball pose. No facial features and no interior colors.

POSES: Create a 2-by-3 sheet of six full-color POSE sprites of the locked human player: front idle holding glove, left profile walking, rear standing, batting stance with wooden bat, pitching wind-up holding baseball, and low fielding crouch with glove. Keep identity, height, scale, uniform, cap, skin, hair, and outline identical across cells.

EXPRESSIONS: Create a 2-by-4 sheet of eight separate HEAD-AND-SHOULDERS EXPRESSION sprites of the locked human player: cheerful smile, calm neutral, excited open-mouth grin, focused determined, surprised, tired with drooping eyelids, sad, and eyes-closed content. Same front-facing head silhouette, cap, brown hair, visible human ears, peach skin, scale, and lighting in all cells.

UNIFORMS AND COSTUMES: Create a 2-by-4 sheet of eight full-body UNIFORM AND COSTUME VARIANT sprites of the locked human player in identical front idle pose: white/navy home uniform; gray/navy away uniform; navy/orange alternate uniform; teal training uniform; orange practice uniform; navy bear-themed hooded onesie; orange lion-themed hooded onesie; teal dinosaur-themed hooded onesie. Costume hoods may suggest animals but the exposed face must remain unmistakably HUMAN with peach skin, human ears, brown hair, and no muzzle or fur.
```

The action sheet used green instead of magenta because magenta despill altered skin tones during the first transparency attempt. This is the accepted final action prompt:

```text
Use case: stylized-concept
Asset type: production-ready pixel-game baseball action sprite sheet for Kbogochi
Input images: Image 1 is the authoritative character/style/action reference; Image 2 is the authoritative corrected in-room human character reference.
Primary request: Create a 2-by-3 sheet of six full-body action sprites of the exact same HUMAN chibi player: batting at contact with wooden bat, pitching follow-through with baseball leaving hand, fielding a ground ball with brown glove, sprinting, joyful victory fist-pump with sparkle pixels, and sleeping curled on a simple navy pillow with small Z pixels.
Character lock: peach human skin, visible human ears, brown side-parted hair, humanoid hands/arms/legs and navy shoes; navy-and-cream cap with red brim; white home uniform with navy trim and small K; head about half total height. Never animal, mascot, plush, blob, paws, muzzle, fur, or animal ears.
Style/medium: crisp late-1990s handheld pixel art, deliberately square pixels, 1-pixel-equivalent dark navy outline, 2-step hard-edged shading, no antialiasing or gradients.
Backdrop: perfectly flat solid #00FF00 chroma-key background for background removal. Entire background one uniform color with no texture, frame, labels, shadows, floor, or lighting variation. Do not use green, lime, teal, or #00FF00 anywhere in sprites.
Composition: orthographic equal-cell grid, generous clear padding, no overlap, consistent sprite scale.
Constraints: no text except tiny K and tiny Z sleep symbols; no captions, dividers, watermark, cast/contact shadows, reflections, fuzzy pixels, partial figures, or cropped sprites.
```

## Transparency and verification

The built-in outputs were converted with the installed `remove_chroma_key.py` helper. Magenta sheets used border sampling, soft matte, and despill. The accepted action sheet used a green key with the same processing, which preserved the human skin and navy/orange palette.

Verification result:

```text
validated=39 rgba=true transparent_corners=true nonempty=true logical_sizes=true
sheet_sizes=actions.png:1536x1024, costumes.png:1774x887, expressions.png:1774x887, poses.png:1536x1024, silhouettes.png:1254x1254
silhouettes=6
poses=6
expressions=8
variants=8
actions=6
```

Visual inspection confirmed transparent backgrounds, readable human anatomy at logical size, consistent brown hair/peach skin/baseball uniform identity, and intact palettes after chroma removal.

## Limitations

- These are generated raster prototypes, not hand-pixelled final animation frames.
- Each extracted PNG is a complete sprite. They are not yet separated into composable hair, face, jersey, cap, and handheld layers from the stage-1 manifest.
- The action set provides key poses, not frame-by-frame animation cycles; animation in production will need cleanup and in-between frames.
