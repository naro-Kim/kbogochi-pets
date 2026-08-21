# Kbogochi Pets — Scale and Letterbox Matrix

## Fixed behavior

- Logical child: **320 × 288**.
- Native content minimum: **320 × 288** logical pixels. The Rust owner applies this conservative window constraint.
- Rendering scale: `floor(min(availableWidth / 320, availableHeight / 288))`, clamped to the declared maximum of **3**. Scale is always 1, 2, or 3.
- Canvas is centered inside the available content area. Any remaining space is intentional `night` letterbox; never stretch, crop, or fractionally scale the canvas/sprites.
- `image-rendering: pixelated` applies to raster assets. Semantic DOM text may use normal font rendering but remains at integer logical sizing.

| Declared scale | Canvas CSS size | Minimum practical content area | Expected letterbox behavior | Required QA observations |
|---:|---:|---:|---|---|
| 1× | 320 × 288 | 320 × 288 | None at exact fit; center with horizontal/vertical bars when larger but below 2× | Every action/footer label, focus ring, dialog actions, and 24 × 20+ target unobscured. |
| 2× | 640 × 576 | 640 × 576 | None at exact fit; equal/near-equal bars for non-multiple extra space | Crisp pet/room edges, correct 2× hit target mapping, no blurry icons/text overlap. |
| 3× | 960 × 864 | 960 × 864 | None at exact fit; unused space remains `night` | Centering, modal focus trap, no per-sprite scale drift, screenshot evidence. |

## Boundary examples

| Available content | Chosen scale | Canvas placement | Result |
|---:|---:|---|---|
| 320 × 288 | 1× | `(0, 0)` | Exact baseline. |
| 639 × 575 | 1× | centered | Canvas stays 320 × 288; surrounding area is letterbox, not a near-2× blur. |
| 640 × 576 | 2× | `(0, 0)` | Exact 2× baseline. |
| 800 × 600 | 2× | `(80, 12)` | 640 × 576 canvas centered with `night` bars. |
| 959 × 863 | 2× | centered | Never promote to fractional 3×. |
| 960 × 864 | 3× | `(0, 0)` | Exact 3× baseline. |
| Below 320 × 288 | unsupported | n/a | Preserve the minimum; request a larger window/content area rather than clip or scale below 1×. |

## Platform checks and fallback

- Windows: test 1×/2×/3× canvas behavior at representative OS display scales (100%, 125%, 150%, 200%) and record the actual physical-pixel result. Fractional *OS* scaling may limit physical-pixel perfection, but application CSS canvas scaling remains whole-number.
- macOS: test Retina and non-Retina displays at declared scales. Record asset sharpness, letterbox centering, title-bar/content inset behavior, and keyboard focus visibility.
- If a host resize reports zero/unstable dimensions during startup, render scale 1 after layout settles; never compute a fractional fallback. If the host is genuinely too small, show native/window-resize guidance outside the canvas or retain the minimum constraint.
- Browser/dev fallback uses the same `PixelViewport` rules. It may show an explicit “Viewport below prototype minimum” note outside the logical game surface; it must not reflow core controls into a different layout.

## QA visual pass criteria

At each declared scale, all five room actions, three conditions, both ability entry points, a setup option, a training row, Costume editor action, result acknowledgement action, focus ring, disabled reason, and missing-asset fallback are visible and operable. QA records screenshots of the exact-fit baseline plus one letterboxed size per scale.
