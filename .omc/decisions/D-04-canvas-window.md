# D-04 — Fixed Canvas and Window Baseline

- **Status:** APPROVED
- **Date recorded:** 2026-08-21
- **Decision owner:** Head Manager
- **Implementation owners:** UX & Pixel Designer for the scale matrix; Tauri/Rust Platform Engineer for native window constraints; Frontend & Gameplay Engineer for rendering
- **Approver:** User / Product Owner
- **Source:** Deep-interview Rounds 12–14 user answers
- **Gates:** G1 visual/native contract, G3 room integration, G6 scale QA, and G7 target-platform evidence

## Decision

The application uses a fixed 320 × 288 logical canvas. The native content width must never be smaller than 320 logical pixels. The prototype renders at whole-number CSS scales with nearest-neighbor sampling and centers the canvas with letterboxing when available space does not exactly match a supported scale.

To avoid vertical clipping, the conservative derived native default is a minimum content height of 288. Scale 1 and scale 2 are the initial required test set; the Designer and Rust owner may add larger whole-number scales through a versioned scale matrix without changing the logical canvas. Fractional canvas or per-sprite scaling is not supported.

The 320 minimum width and 320 × 288 canvas are user-approved. The 288 minimum height and initial scale set are reversible implementation safeguards subject to user change if platform evidence supports another accessible fallback.

## Acceptance effect

QA must test every declared scale on actual builds, including visible focus, click targets, text, no clipped critical control, deliberate letterboxing, and representative Windows display scaling plus macOS Retina/non-Retina behavior.

