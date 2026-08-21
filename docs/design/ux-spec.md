# Kbogochi Pets — Stage 1 UX Specification

## Status and scope

- **Version:** 1.0
- **Owner:** UX & Pixel Designer
- **Applies to:** the first local-first prototype only
- **Fixed decisions consumed:** D-03 colorful pixel room; D-04 320 × 288 logical canvas; D-02 hybrid care; D-10 pending-result mutation block

This is an implementation contract, not a balance specification. Durations, stat values, eligibility thresholds, and reward magnitudes remain symbolic until D-01 approval. UI copy must not manufacture numeric values: use catalog-provided copy or neutral labels such as “Timed activity” and “Effect details available after completion.”

## Experience goal and first-session flow

The first-session path is `Setup → appearance preview → confirm → committed Room`. A clean profile must be able to finish it in ten minutes without outside instruction. Setup is one paged flow with a persistent preview and an explicit final confirmation; it never asks the player to choose a permanent baseball role.

1. **Setup/name:** Enter a name, see validation inline, and continue only when valid.
2. **Appearance:** Choose body preset, body type, color, hair, face, eyes, lips, and each costume slot. Selection updates the preview immediately in the uncommitted draft.
3. **Confirm:** Review name and the assembled pet, then select **Create pet**.
4. **Commit:** Show a blocking “Creating your pet…” state. Enter Room only after the native commit response succeeds.
5. **Room:** Make care, training, Costume, three conditions, and both ability tracks discoverable at first glance.

Back/Edit retains the complete in-memory draft. A failed first save keeps that draft, names the failure without exposing a path or save contents, and offers Retry and Edit; it never enters Room optimistically.

## Logical canvas and regions

All coordinates are logical pixels in an exact **320 × 288** child. Use integer coordinates and integer source-asset placement only. The visual surface is semantic DOM with layered pixel images; it is not a single keyboard-inaccessible canvas.

| Region | Bounds `(x, y, w, h)` | Contract |
|---|---:|---|
| Canvas safe inset | `4, 4, 312, 280` | No essential text, focus ring, or action edge may cross this inset. |
| Room action rail | `4, 4, 312, 28` | Five equal top-level action buttons: Train, Eat, Play, Rest, Costume. |
| Room stage | `4, 36, 312, 158` | Colorful room layers and the pet focal point; decorative layers never cover interactive UI. |
| Pet composition box | `128, 88, 64, 80` | 64 × 64 pet sprite baseline at `(160, 152)`; shadow is below it. |
| Activity/status strip | `4, 196, 312, 22` | Current activity or reassuring idle copy; status detail button at the right. |
| Conditions footer | `4, 222, 312, 62` | Health, Mood, Energy always visible, plus two ability-track buttons. |
| Standard modal | `24, 28, 272, 232` | Scrim behind; focus is trapped; title, body, primary action, secondary/close action. |
| Dialog safe body | `36, 54, 248, 154` | Scroll only inside this body; title/actions remain visible. |

Each separated room background/decor/furniture/foreground plate uses the Room stage's exact local size, **312 × 158**, and mounts at canvas `(4, 36)`. Room plates do not use 320 px canvas-width exports, side bleed, or runtime clipping.

The room action rail uses five labelled buttons at `56 × 24` logical pixels, with 8 px internal outer padding and 4 px gaps. A visible focus outline may extend 2 px beyond the visual button while remaining within the canvas safe inset. All other pointer targets are at least `24 × 20` logical pixels; icon-only controls require an accessible name and an adjacent text label in the same dialog/region.

## Room information architecture

**Always visible:** Train, Eat, Play, Rest, Costume; Health, Mood, Energy; a neutral or active activity strip; the pet’s name; and entry points for Pitching and Position-player ability tracks.

**One interaction away:** Each ability track opens from the footer and contains its five named values, short plain-language meaning, and a Back action. The room never asks the player to choose one track over the other.

**Room state cues:**

| State | Stage cue | Action availability and feedback |
|---|---|---|
| Idle / no pending receipt | Pet idle loop; room is bright | Train, Eat, Play, Rest, Costume available subject to domain eligibility. |
| Timed training/play/rest active | One small activity badge plus a matching non-gameplay effect loop | Train, Eat, Play, Rest show disabled reason `activity-active`; Costume and status remain available. |
| Eligibility blocked | No punitive stage change | Disabled action has a visible reason such as `condition-too-low`; click/focus reads the reason. |
| Unacknowledged completion receipt | Result dialog appears before normal room interaction | **All save-mutating actions are blocked:** Train, Eat, Play, Rest, Costume. Status, recovery, and navigation remain reachable. |
| Commit in flight | Existing committed values remain displayed; small busy badge | Triggering control is busy and repeat activation is prevented; do not imply success before commit. |
| Save read-only/recovery | Desaturated UI badge, never the pet itself alone | Mutation controls state `save-read-only`; Retry, recovery explanation, and Exit/reset path follow native response. |
| Missing image asset | Deliberate checkerboard/silhouette fallback at the same bounds | Setup/Room remains usable; show a privacy-safe diagnostic ID, not a filesystem path. |

D-10 governs the pending-result state even where earlier product wording says Costume remains available during a timed activity: Costume remains available *during an active timed activity only when no result is pending*. A pending unacknowledged result blocks every save mutation until its acknowledgement commit succeeds.

## Interaction specifications

### Setup and customization

- Required categories appear as labelled option groups. Each option has a visible selected state, keyboard focus state, and accessible name in the form `Hair: Short side part`.
- Options use a 2-column grid of `112 × 28` logical-pixel buttons inside the standard modal; selected is not indicated by color alone (outline plus check pixel).
- The preview uses the same `pet.composite.v1` layer recipe as Room. Changes are draft-only until **Create pet** or Costume **Save** receives a commit response.
- “Randomize” is out of scope; it would conceal whether every required category was chosen.
- Confirmation names every chosen category in text for screen-reader and missing-asset fallback purposes, not only by sprite appearance.

### Training catalog

- Train opens a modal containing exactly four data-driven entries: Bullpen Pitching, Tee Batting, Fungo Drill, and Conditioning.
- Each entry is a `240 × 34` logical-pixel row with title, category icon, brief select-and-observe description, availability, and a Details/Start path. It must not look like an input-timing mini-game.
- Detail shows duration/effect text from the supplied catalog, eligibility state, and `Start`. When values are still fixture-only, label them **Prototype values** rather than presenting them as final balance.
- Starting shows a confirmation dialog with Cancel and Start activity. Once committed, return to Room with the active badge; no result is previewed early.

### Care and Costume

- Eat is an immediate idle-only action; after a successful commit show a short non-blocking “Care updated” cue. It does not show a result receipt.
- Play and Rest use the same select-and-observe confirmation and active-state model as training.
- Costume opens the appearance editor with current persisted selection preloaded. A save during an active timed activity is allowed; it preserves that activity. The dialog labels Costume “Appearance only — no stat effect.”
- On a pending result, all mutation controls remain visible but are disabled with a single consistent message: “Review this result before making changes.”

### Result and recovery

- On bootstrap/resume, show the oldest unacknowledged receipt first (`resolvedAt`, then `activityId` tie-break) before normal room interaction.
- Result lists the activity title, requested/effective deltas supplied by the receipt, and a separate “Capped” marker for each `cappedKey`; never infer or recompute a reward from current data.
- **Continue** acknowledges the receipt and stays busy until the durable acknowledgement succeeds. If it fails, keep the dialog open with Retry; do not unlock mutations.
- Recovery screens have a clear state title: `Save recovered`, `Save needs attention`, `This save needs a newer app`, or `Could not save changes`. Corrupt/newer states never hide destructive reset behind a generic close button; reset uses native confirmation after a clear data-loss explanation.

## Accessibility and motion

- Use semantic buttons, labelled inputs, headings, dialog roles, live-region announcements for validation/commit/recovery, and normal Tab/Shift+Tab/Enter/Space/Escape behavior.
- Hover is supplementary. Keyboard focus uses a 2 px `focus` ring plus a 1 px dark separation edge; disabled reason text is announced on focus.
- Do not rely on red/green, palette hue, animation, or tiny icon shape as the sole carrier of state. Selected/active/pending states use text, outline, and icon together.
- At logical scale 1, use the tokenized 5 px pixel font only for short labels; messages and values use the readable 8 px UI font with at least 10 px line height.
- `prefers-reduced-motion` freezes decorative bob/sparkle frames at frame 0 and replaces flashing completion effects with the static result badge. Activity elapsed-time behavior does not change.
- The canvas cannot shrink below 320 × 288 logical pixels. If host content is smaller, retain scale 1 and provide window-resize guidance rather than clipping or fractional scaling.

## First-session and discoverability acceptance checklist

For a clean profile, every item below must pass (100% required-control pass rule):

1. Name can be entered, corrected, and retained when navigating Back/Edit.
2. Every required appearance category is visible, selectable, and reflected in the preview/final confirmation.
3. Failed creation retains the complete draft and Retry does not discard it.
4. Confirmed Room shows the chosen name/appearance plus Train, Eat, Play, Rest, Costume, Health, Mood, Energy, Pitching, and Position player.
5. Both five-stat ability lists open in one interaction, with no role-lock language.
6. Training presents all four drills and makes active, unavailable, complete, result, and recovery states understandable without animation alone.
7. Keyboard focus, labels, disabled explanations, missing-asset fallback, scale-1 legibility, and reduced-motion static states are usable on each wireframed screen.

See `wireframes/` for exact low-fidelity layout references, `tokens.md` for visual rules, `layer-recipes.md` for composition, `asset-manifest.json` for stable IDs, and `scale-matrix.md` for scale/window behavior.
