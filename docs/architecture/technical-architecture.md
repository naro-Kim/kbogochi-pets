# Kbogochi Pets Prototype Technical Architecture

**Status:** Reconciled contract-authoring baseline using the approved reversible D-08, D-09, and D-10 defaults; implementation freeze still requires canonical schemas/fixtures and independent recheck
**Scope:** First playable Windows/macOS prototype
**Source of truth:** [Deep Interview Spec](../../.omc/specs/deep-interview-kbogochi-pets.md); [PRD](../product/PRD.md) for approved product decisions; [Game-System Specification](../product/game-system-spec.md) for authoritative gameplay behavior and receipt shape
**Owners:** Head Manager for decisions; Frontend & Gameplay Engineer for TypeScript game rules; Tauri/Rust Platform Engineer for the native boundary; UX & Pixel Designer for the visual contract; QA & Release Verifier for independent evidence

## 1. Architecture goals

The prototype is a local-first modular monolith: one React single-page application inside one Tauri 2 process, with no required server. It must make the personalization-to-room path fast to build while treating save integrity and elapsed-time rewards as release-critical.

The following invariants override implementation convenience:

1. Framework-independent TypeScript is the only owner of game rules, including drills, care effects, ability changes, condition changes, caps, and activity transitions.
2. Rust is the only owner of application-data paths, durable file replacement, recovery, migration orchestration, stale-write rejection, and native lifecycle/security behavior.
3. The webview receives no arbitrary filesystem, shell, process, or network access.
4. The Product Owner-approved hybrid care topology is fixed: at most one timed activity is active; Training, Play, and Rest are mutually exclusive; Eat is immediate and unavailable during a timed activity; Costume is an untimed persisted appearance change, and Costume/status remain available.
5. A completed activity's state change is durably committed before the UI presents it as committed.
6. Reward application is exactly once. A completion presentation remains pending until the user acknowledges it; after acknowledgement it is not shown again. An unacknowledged receipt is presented before normal room interaction and blocks every other save-mutating action—Train, Eat, Play, Rest, and Costume changes—with typed reason `completion-receipt-pending`. Status inspection, acknowledgement, recovery, and navigation remain available.
7. Gameplay remains fully functional offline and analytics has no network-capable implementation before consent, provider, retention, endpoint, and privacy decisions are approved.
8. The Product Owner-approved gameplay surface has a fixed 320 × 288 logical coordinate system and is displayed only at whole-number CSS scale factors.

## 2. System context and runtime shape

```mermaid
flowchart LR
    User["Player"] --> UI["React UI\n320 × 288 logical surface"]
    UI --> App["Application services\nbootstrap, commands, resume resolution"]
    App --> Domain["Pure TypeScript domain\nmodels, catalogs, transitions, validation"]
    App --> Store["Zustand stores\nsnapshots and UI coordination"]
    App --> Port["Typed NativePort"]
    Port --> IPC["Narrow Tauri commands"]
    IPC --> Persist["Rust persistence service\nvalidate, migrate, CAS, atomic replace"]
    Persist --> Files["Versioned JSON\napp-data directory"]
    App --> Analytics["AnalyticsSink\nNo-op by default"]
    Analytics -. "only after policy approval and consent" .-> Provider["Approved endpoint"]
```

There is no backend in the prototype. Closing the application stops all execution. Progress while closed is represented by persisted UTC instants and resolved on the next bootstrap or native resume notification.

## 3. Frontend architecture

### 3.1 Dependency direction

Frontend dependencies point inward:

```text
routes/features -> application services -> domain
routes/features -> state -> domain
application services -> platform ports
platform adapters -> Tauri API
domain -> no React, Zustand, Tauri, browser globals, or wall-clock globals
```

Imports in the reverse direction are disallowed. In particular, domain modules cannot import React components, stores, command adapters, or `Date.now()`.

### 3.2 TanStack Router

Meaningful, reloadable screens are routes. Transient panels, confirmations, selectors, and result animations are component state.

| Route | Responsibility | Entry guard |
|---|---|---|
| `/` | Bootstrap and redirect only | Wait for native load/recovery state |
| `/setup` | Name and modular appearance creation | Redirect to `/room` when a pet already exists unless explicitly editing |
| `/room` | Pet room, header actions, condition footer, active activity summary | Requires a valid pet |
| `/training` | Four-drill catalog and activity-start confirmation | Requires a pet; disables start when a timed activity exists |
| `/costume` | Post-setup appearance/costume editing | Requires a pet; remains available during timed activity |
| `/settings` | Recovery/reset entry points and future analytics consent | Available after bootstrap |

Ability details should initially be a nested route or route-level modal under `/room` only if it must be linkable/back-button aware; otherwise it remains a dialog. Drill confirmation, appearance-part pickers, error dialogs, and completion presentation are not routes.

The root route owns an `AppBootstrapBoundary` with explicit states: `loading`, `missing`, `ready`, `recovered`, `corrupt`, `incompatibleNewer`, and `fatalIo`. No child route reads native storage directly.

### 3.3 React module boundaries

- `app/`: providers, router construction, bootstrap boundary, global error boundary, and composition only.
- `routes/`: route declarations and route-level loading/guard behavior. Route files remain thin.
- `features/setup/`: draft personalization workflow and validation messages.
- `features/room/`: room composition, care actions, status footer, and ability detail.
- `features/training/`: drill catalog, start confirmation, active timer display, and completion presentation.
- `features/costume/`: persisted appearance edits and asset-layer preview.
- `features/settings/`: safe reset/recovery UI and approved analytics controls.
- `ui/pixel/`: logical viewport, letterboxing, layered sprite renderer, pixel-safe primitives, tokens, and focus/hover states.
- `application/`: use cases that combine domain transitions, stores, and ports: bootstrap, persist transition, start activity, resolve on resume, acknowledge result, and analytics coordination.
- `domain/`: pure models, data catalogs, validators, clocks, and deterministic transitions.
- `state/`: Zustand stores and selectors; no rule calculations.
- `platform/`: ports plus Tauri and test/browser adapters.

### 3.4 Zustand ownership

Use two small stores rather than a single catch-all store:

1. `sessionStore` holds the last committed `GameState`, committed revision, bootstrap/recovery state, current persistence status, and ordered pending completion receipts. It exposes application-level commands but does not calculate game outcomes. The oldest unacknowledged receipt is selected for presentation; the store does not collapse the persisted receipt array into a second source of truth.
2. `uiStore` holds ephemeral cross-route presentation state such as active dialog, selected room panel, reduced-motion preference, and temporary notices. Setup form drafts should remain local form state unless navigation requires a draft store.

Derived values such as action availability, remaining duration, condition labels, and stat projections come from pure domain selectors. Stores may call application services; React components must not call Tauri commands directly.

Do not optimistically present a reward as committed. Optimistic appearance selection is acceptable inside an uncommitted setup/costume draft, but confirmed mutations update the store only from the native commit response.

## 4. Pure TypeScript domain

### 4.1 Core types

The domain uses branded string identifiers and tagged unions rather than scattered booleans.

```ts
type PetId = Brand<string, "PetId">;
type ActivityId = Brand<string, "ActivityId">;
type TransitionId = Brand<string, "TransitionId">;
type DefinitionId = Brand<string, "DefinitionId">;
type UtcInstant = Brand<string, "UtcInstant">; // strict RFC 3339, normalized to Z

interface GameState {
  pet: Pet | null;
  activeActivity: TimedActivity | null;
  completionReceipts: CompletionReceipt[];
}

interface Pet {
  id: PetId;
  name: string;
  appearance: Appearance;
  conditions: Conditions;
  abilities: Abilities;
}

interface TimedActivity {
  id: ActivityId;
  kind: "training" | "play" | "rest";
  definitionId: DefinitionId;
  definitionVersion: number;
  startedAt: UtcInstant;
  completesAt: UtcInstant;
  plannedOutcome: ActivityOutcome;
}

interface CompletionReceipt {
  activityId: ActivityId;
  definitionId: DefinitionId;
  resolvedAt: UtcInstant;
  outcome: AppliedOutcome;
  acknowledgedAt: UtcInstant | null;
}

interface AppliedOutcome {
  requested: ActivityOutcome;
  appliedAbilityDeltas: Partial<Record<AbilityKey, number>>;
  appliedConditionDeltas: Partial<Record<ConditionKey, number>>;
  cappedKeys: Array<AbilityKey | ConditionKey>;
}
```

`Appearance` contains stable asset IDs for body preset/type, palette/color, hair, face, eyes, lips, and costume slots. `Abilities` contains all five pitching and five position-player values. `Conditions` contains health, mood, and energy. The `CompletionReceipt` and `AppliedOutcome` definitions above follow the authoritative game-system contract: requested deltas preserve intent, applied deltas record the effective bounded change, and `cappedKeys` makes capped results truthful in the UI. D-08 owns name/ID/schema bounds; D-01 owns stat and balance bounds. Implementations consume those recorded constants rather than guessing literals in UI code.

The active activity stores a version and a planned deterministic outcome calculated when it starts. This prevents a later drill-catalog balance edit from changing an activity already in progress. If random outcomes are added later, the activity must also store a seed or the fully planned outcome; completion must never call ambient randomness.

### 4.2 Data-driven content

The four initial drills live in a typed, versioned catalog:

- `bullpen-pitching`
- `tee-batting`
- `fungo-drill`
- `conditioning`

A `DrillDefinition` supplies display asset/message IDs, duration, eligibility predicate, planned gains, and condition costs. Components render catalog data and do not switch on individual drill IDs. Care definitions should use the same content/transition pattern once their exact prototype depth is approved.

Presentation strings and asset IDs may be data-driven, but visual animation and copy are not persisted as authoritative game rules. A receipt stores `definitionId` and the full requested/effective/capped semantic outcome needed to reconstruct a truthful result summary.

### 4.3 Pure transitions and clocks

Every mutation is represented by a pure function returning either a typed domain error or a proposed state plus transition metadata. Required functions include:

```text
createPet(draft, rules) -> ProposedTransition
updateAppearance(state, appearance, rules) -> ProposedTransition
startActivity(state, definition, now, activityId, transitionId) -> ProposedTransition
inspectActivity(state, now) -> Pending | ReadyToResolve
resolveActivity(state, activityId, now, transitionId, rules) -> ProposedTransition
acknowledgeCompletion(state, activityId, now, transitionId) -> ProposedTransition
applyImmediateCare(state, careDefinition, now, transitionId) -> ProposedTransition
```

Time-dependent functions accept a `Clock`/instant argument. Production supplies wall-clock UTC; tests supply fixed instants. Parsing rejects missing offsets, invalid dates, non-finite epoch conversions, `completesAt < startedAt`, and values outside an agreed safe range. The UI may format local time, but local time never enters persistence or transition decisions.

Domain validation runs before a proposed transition crosses IPC. Rust repeats boundary and contract validation because webview input is untrusted, but it does not recompute game rewards.

## 5. Tauri 2 native boundary

### 5.1 Port and command surface

The frontend depends on a `NativePort`; only `TauriNativeAdapter` imports `@tauri-apps/api`. A memory adapter supports browser development, component tests, and Playwright workflows without weakening production capabilities.

Initial commands:

| Command | Purpose | Important response states |
|---|---|---|
| `load_save` | Load, recover, migrate, and validate current save | `missing`, `ready`, `recovered`, `corrupt`, `incompatibleNewer`, `ioError` |
| `commit_transition` | Atomically compare, validate, and persist one proposed transition | `committed`, `alreadyCommitted`, `retryHorizonExceeded`, `revisionConflict`, `preconditionFailed`, `invalidPayload`, `ioError` |
| `reset_save` | Explicit user-confirmed reset while preserving/quarantining the old file | `reset`, `ioError`; never called silently |

If analytics is later approved, it receives separate purpose-built commands such as `load_analytics_state`, `set_analytics_consent`, `enqueue_analytics_event`, `flush_analytics`, and `reset_analytics_identity`. It must not reuse gameplay commands or gain a general HTTP/filesystem API.

`commit_transition` accepts:

- `expectedRevision` from the last committed load/commit;
- a stable `transitionId` generated once and reused for retries;
- a tagged `transitionKind`;
- an optional activity precondition (`activeActivityId` for start/resolve/ack as applicable);
- the proposed current-schema `GameState`.

Under the D-09-approved single-writer mechanism, Rust loads the current envelope, checks for the transition ID in the bounded commit ledger, checks revision and operation-specific structural preconditions, validates the proposed envelope shape and D-08 limits, increments the revision itself, records the transition ID, and performs the durable replacement. A repeated request whose transition ID is still retained returns the committed snapshot. A request with a different transition ID and stale revision returns a conflict for the application service to reload and re-evaluate.

The envelope exposes a ledger floor revision (or an equivalent versioned marker approved by D-10). If a retry's transition ID is absent and its expected revision predates that floor, Rust returns `retryHorizonExceeded` with the authoritative snapshot and does not execute the proposal. The application then checks an operation-specific durable postcondition: receipt by activity ID for resolve, `acknowledgedAt` for acknowledgement, or the matching active activity for start. If the postcondition proves the mutation, it treats the snapshot as committed; otherwise it reports an uncertain expired retry and requires explicit recovery/user action. Immediate Eat or Costume is never replayed automatically after the horizon because its effect may already have committed. This fallback preserves at-most-once behavior when indefinite `alreadyCommitted` memory is impossible.

For activity resolution, Rust structurally verifies that the persisted active activity ID matches the precondition, the proposal removes that activity, and the proposal adds the matching completion receipt. Rust deliberately does not verify gains/cost formulas; shared cross-language fixture tests verify that the TypeScript-produced document conforms to the storage contract.

### 5.2 Trust boundary and capabilities

- Resolve all paths inside Rust from the Tauri application-data directory.
- Accept no path, URL, shell command, process name, or unrestricted byte payload from the webview.
- Register only reviewed custom commands for the main application window.
- Keep Tauri capabilities limited to those commands and necessary core window behavior.
- Do not ship filesystem, shell, process, opener, clipboard, or HTTP plugin permissions merely for convenience.
- Keep the Content Security Policy restrictive: packaged assets and Tauri IPC only by default; no remote script, image, or connection origin.
- Bound save size before allocation and bound every list/string in the schema using the exact reversible defaults recorded in `.omc/decisions/D-08-contract-bounds.md`.
- Redact pet name, full save documents, local paths, analytics identifiers, and user content from production logs.
- Keep signing credentials and any future provider secrets outside source control and frontend bundles.

The app supports one running writer instance through the D-09-approved default: native single-instance enforcement, in-process commit serialization, and revision CAS. A second launch activates the existing instance or exits without touching the save. An in-process mutex alone is not sufficient. G1 contract freeze requires the exact mechanism, failure state, and reproducible two-process test/harness design recorded in `.omc/decisions/D-09-single-writer.md`; it does not require runtime proof before the native scaffold exists. Automated two-process proof is a G2 requirement, and QA repetition on actual Windows/macOS release candidates is a G7 requirement.

### 5.3 Native lifecycle

Tauri emits a narrow lifecycle notification on window/app resume or focus recovery. The event carries no gameplay state. The application service responds by calling `load_save`, obtaining `now` from its injected clock, and invoking the same pure resolution flow used at initial bootstrap. Duplicate focus/resume events are harmless because transition IDs and activity preconditions make commits idempotent.

Rust does not run a background daemon, timer, or reward engine. Window close behavior must not imply continued process execution.

## 6. Versioned save contract

### 6.1 On-disk envelope

The interoperable shape is defined under `docs/contracts/**` by checked-in JSON Schema plus valid/invalid fixtures. Rust serde types and TypeScript runtime schemas must both pass those fixtures. JSON Schema owns transport shape and D-08 limits; TypeScript owns gameplay meaning.

The following is the canonical content for the shared capped-result fixture `docs/contracts/save/fixtures/v1/valid/capped-outcome.json`. Its `0..100` stat range is an explicit D-01 fixture-only balance table; its D-08 string/list shape and its requested/effective/capped receipt relationship are normative.

```json
{
  "schemaVersion": 1,
  "revision": 7,
  "writtenAt": "2026-08-21T06:00:00.000Z",
  "ledgerFloorRevision": 7,
  "commitLedger": [
    {
      "transitionId": "transition-resolve-tee-001",
      "revision": 7,
      "kind": "resolveActivity",
      "subjectActivityId": "activity-tee-001"
    }
  ],
  "game": {
    "pet": {
      "id": "pet-001",
      "name": "Rookie",
      "appearance": {
        "bodyPresetId": "body-rookie",
        "bodyTypeId": "body-type-a",
        "colorId": "palette-home",
        "hairId": "hair-short-01",
        "faceId": "face-round-01",
        "eyesId": "eyes-bright-01",
        "lipsId": "lips-smile-01",
        "costumeSlots": {
          "uniform": "uniform-home-01",
          "cap": "cap-home-01"
        }
      },
      "conditions": {
        "health": 80,
        "mood": 72,
        "energy": 0
      },
      "abilities": {
        "pitching": {
          "velocity": 10,
          "control": 10,
          "movement": 10,
          "pitcherFielding": 10,
          "pitchingStamina": 10
        },
        "positionPlayer": {
          "contact": 100,
          "power": 12,
          "fielding": 10,
          "throwing": 10,
          "speed": 10
        }
      }
    },
    "activeActivity": null,
    "completionReceipts": [
      {
        "activityId": "activity-tee-001",
        "definitionId": "tee-batting",
        "resolvedAt": "2026-08-21T06:00:00.000Z",
        "outcome": {
          "requested": {
            "abilityDeltas": {
              "contact": 5,
              "power": 2
            },
            "conditionDeltas": {
              "energy": -12
            },
            "presentationId": "result.tee-batting.complete"
          },
          "appliedAbilityDeltas": {
            "contact": 2,
            "power": 2
          },
          "appliedConditionDeltas": {
            "energy": -5
          },
          "cappedKeys": ["contact", "energy"]
        },
        "acknowledgedAt": null
      }
    ]
  }
}
```

`schemaVersion` changes only for on-disk compatibility changes. `revision` changes on every successful commit and is assigned by Rust. `commitLedger` is a bounded retry/idempotency ledger, and `ledgerFloorRevision` makes its oldest supported retry boundary explicit. Completion receipts are separately bounded product records.

Completion receipts are capped at the D-08-approved total of 20, with retention governed by `.omc/decisions/D-10-receipt-ledger-retention.md`. Before appending, evict acknowledged receipts oldest `resolvedAt` then `activityId`; never evict an unacknowledged receipt. If no safe eviction can satisfy the cap, return a typed capacity error without mutation. Present pending receipts in the same deterministic order, and acknowledge all of them before Train, Eat, Play, Rest, or Costume may mutate the save.

The commit ledger holds at most 64 entries. Entries that prove the currently active activity start or an unacknowledged result resolution are pinned and count toward that bound; when adding an entry, Rust evicts the oldest unpinned entry. Ledger eviction advances the explicit retry floor; after that horizon, the §5.1 expired-retry fallback applies instead of replaying an unknown mutation. Cross-language fixtures cover the last retained entry, first evicted revision, pinned-entry behavior, receipt capacity, and an unacknowledged receipt at capacity.

Analytics consent and event queues should live in a separate versioned `analytics-state.json` so identity deletion/opt-out cannot damage the pet save and gameplay reset does not accidentally create or transmit telemetry. If product explicitly requires consent to travel with the gameplay save, that is a recorded contract change, not an ad hoc field.

### 6.2 Migration and recovery

Rust loads only known versions and applies deterministic sequential migrations (`v1 -> v2`, never an untested jump). The original file is preserved until the migrated current-schema file is durably committed. Both languages validate the resulting current version.

Save outcomes are distinct:

- **Missing:** begin setup; no error.
- **Valid:** return the committed snapshot and revision.
- **Interrupted write:** inspect the primary, sibling temporary file, and last-known-good backup according to a documented recovery order; recover only a fully valid highest-revision candidate and report that recovery occurred.
- **Corrupt:** quarantine/preserve the bytes and return a typed recovery state. Never auto-reset.
- **Newer incompatible:** preserve untouched and block mutation with an explanatory state.
- **I/O failure:** return a retryable or fatal typed error without exposing sensitive paths.

The write procedure is: serialize to a sibling temporary file, flush file contents, perform the platform-tested replacement/backup sequence, and synchronize the parent directory where supported and meaningful. Windows and macOS replacement semantics require native integration tests and actual-platform interruption/recovery evidence; this document does not assume they are identical.

## 7. UTC resolution and exactly-once behavior

```mermaid
sequenceDiagram
    participant UI as React/application service
    participant D as Pure TS domain
    participant R as Rust persistence
    participant F as Save files

    UI->>R: load_save()
    R->>F: recover/migrate/read
    F-->>R: revision N + active activity
    R-->>UI: committed snapshot
    UI->>D: inspect/resolve(snapshot, injected now)
    D-->>UI: proposed state + stable transitionId
    UI->>R: commit_transition(expected N, activity precondition, proposal)
    R->>R: ledger, revision, structure, limits
    R->>F: temp + flush + replace + backup
    F-->>R: durable revision N+1
    R-->>UI: committed snapshot + pending receipt
    UI->>UI: present completion result
    UI->>R: commit acknowledgement transition
```

Resolution rules:

1. `now < completesAt`: keep the activity active. Remaining time is a display derivation only.
2. `now >= completesAt`: resolve using the activity's stored definition version/planned outcome and the current rules contract.
3. Clamp each requested gain/cost once, record requested and effective deltas plus capped keys in `AppliedOutcome`, then apply the effective deltas, remove the active activity, and add an unacknowledged receipt with the matching `definitionId` in one proposed transition and one durable native commit.
4. Only the committed response updates the store and opens result presentation.
5. A lost-response retry with the original transition ID returns `alreadyCommitted` with the committed state only while that record remains inside the 64-entry ledger horizon. After eviction, Rust returns `retryHorizonExceeded` with authoritative current state and performs no mutation; the application follows the §5.1 structural-postcondition or uncertain-recovery path instead of claiming the historical response.
6. A relaunch after commit but before acknowledgement sees the unacknowledged receipt and presents it again. This is intentionally at-least-once until the user dismisses it, avoiding a lost result. Once the acknowledgement commit succeeds, later launches do not present it.
7. On bootstrap/resume, present unacknowledged receipts deterministically by oldest `resolvedAt`, then `activityId`, before normal room interaction. While any such receipt exists, reject Train, Eat, Play, Rest, and Costume mutations with `completion-receipt-pending`; read-only status, navigation, acknowledgement, and recovery remain available.
8. Acknowledgement is its own durable transition. A committed snapshot showing `acknowledgedAt`—returned as `committed`, retained-horizon `alreadyCommitted`, or verified after `retryHorizonExceeded`—unblocks mutations only when no unacknowledged receipt remains. Closing or losing the response keeps the safe blocked/present-again behavior until reload/retry proves acknowledgement.

The distinction in step 6 is important: durable reward application can be exactly once; pixels displayed before a crash cannot be transactionally coupled to disk. QA should treat replay before acknowledgement as the same pending result, not a second completion. Reappearance after a committed acknowledgement is a defect.

Backward system-clock movement leaves the activity pending and never produces negative rewards or duration. Daylight-saving changes do not affect UTC comparisons. Deliberate clock manipulation and monotonic time across shutdown are prototype non-goals.

## 8. Analytics boundary

Analytics is a replaceable application port, not a dependency of domain transitions.

- `AnalyticsSink` has a no-op implementation enabled by default.
- The domain/application layer emits semantic candidates only after the corresponding gameplay commit succeeds.
- An allow-list mapper creates payloads from event type, event schema version, UTC occurrence time, coarse app/build metadata, and a resettable random anonymous ID.
- Pet name, pet ID, appearance IDs, abilities, conditions, save content, free text, local paths, and direct identity are prohibited payload fields.
- Candidate event IDs are deterministic from the committed transition where possible, so queue retries deduplicate without influencing gameplay.
- Before consent, no anonymous identifier is created and no event is persisted or transmitted.
- After consent, events may enter a bounded local queue. Offline/network failure never blocks or rolls back gameplay.
- Opt-out stops collection and transmission immediately and deletes the queue and anonymous ID. Re-consent creates a new unrelated ID.
- Provider code, endpoint allow-list, retention, retry policy, privacy copy, and network capability remain absent until approved.

If enabled, prefer a purpose-built Rust delivery command with an exact endpoint allow-list over exposing general webview HTTP access. Analytics failures are observable in privacy-safe diagnostics but never surface as gameplay failures.

## 9. 320 × 288 rendering architecture

The visual surface is semantic React DOM with layered pixel assets, not a monolithic canvas. This preserves normal focus, labels, keyboard interaction, and component testing.

`PixelViewport` owns a fixed 320 × 288 logical child. It measures available content space and chooses:

```text
scale = clamp(floor(min(availableWidth / 320, availableHeight / 288)), 1, approvedMaxScale)
```

The child is centered in a letterbox wrapper and transformed from the top-left at that whole-number CSS scale. The native window minimum content size is 320 × 288; smaller content is unsupported rather than silently clipping core controls. The designer supplies approved maximum scale and window recommendations.

Rendering rules:

- Use source assets on the agreed pixel grid, integer logical positions/sizes, and deterministic named layer order.
- Apply nearest-neighbor image rendering (`image-rendering: pixelated` plus tested fallback) and disable smoothing for any small canvas used only for effects.
- Never resize an individual sprite fractionally to fit a component.
- Keep room layers ordered as background, decor, furniture, pet shadow, pet body/customization layers, effects, foreground, and UI.
- Load assets through stable manifest IDs with dimensions, anchors, frame counts, palette, and manifest version; missing/incompatible assets show a deliberate fallback and diagnostic.
- Keep hit targets, focus indicators, and text readable at logical scale 1. Hover is supplemental, never the only affordance.
- Respect reduced motion without changing activity timing or completion semantics.

Whole-number CSS scaling and nearest-neighbor sampling prevent browser interpolation in the supported layout. Exact source-pixel-to-physical-pixel mapping cannot be guaranteed under every fractional operating-system display scale; QA must test the supported Windows display scales and macOS Retina/non-Retina configurations and record any unavoidable platform behavior.

## 10. Testing architecture

### 10.1 Automated layers

| Layer | Tool | Required coverage |
|---|---|---|
| Pure domain | Vitest | all transitions, D-08 bounds, one-active rule, `completion-receipt-pending` for Train/Eat/Play/Rest/Costume mutations, four catalog entries, fixed clocks, `now == completesAt`, backward time, duplicate proposal inputs, catalog-version behavior |
| Contract | Vitest + Rust tests over `docs/contracts/**` shared fixtures | current valid/invalid envelopes, authoritative capped-outcome receipt, D-08 numeric/list/string/file/receipt/ledger limits, UTC parsing, command request/response shapes, every supported migration |
| Application/store | Vitest | bootstrap states, conflict reload/re-evaluate, lost-response retries inside the 64-entry horizon, `retryHorizonExceeded` after eviction, resume event dedupe, deterministic oldest-pending presentation, acknowledgement-before-any-save-mutation, analytics no-op/consent gates |
| React behavior | React Testing Library | setup flow, route guards, action enablement, focus/keyboard states, recovery UI, room/footer visibility, completion presentation |
| Frontend workflows | Playwright from `tests/e2e/**` against memory/native test adapter | first launch through room, save/reload simulation, training start, pre/post completion, all five mutation blocks before result acknowledgement, costume availability during an active activity, no network before consent |
| Rust native | `cargo test` | serialization, migrations, D-08 size limits, stale revisions, ledger floor/eviction fallback, operation preconditions, interrupted-write candidates, backup recovery, path safety, and—at G2—the D-09-approved two-process writer scenario |

Tests use fixed IDs, fixed UTC instants, temporary app-data directories, and fault-injected filesystem operations. They do not sleep for real drill durations and do not mutate production user data.

Playwright proves the frontend workflow and adapter contract; it does not by itself prove packaged Tauri behavior. Cross-language fixture tests catch schema drift. A separate QA agent reviews evidence and runs packaged workflows.

### 10.2 Packaged and platform verification

CI should run typecheck, lint, Vitest, frontend build, Rust formatting/lints/tests, contract fixtures, and dependency audits. Native release candidates build on Windows and macOS runners or verified native machines.

For each release candidate, record version/build ID, git revision, OS version, architecture, toolchain versions, artifact format/path, checksum, signing/notarization status, and smoke results. G7 actual-platform checks cover install, launch, D-09 concurrent launch/single-writer behavior, first setup, save/reload, activity start, close/reopen after injected/test-shortened completion, exactly-once reward, result acknowledgement, corrupt/recovery state, and uninstall residue expectations.

Unsigned development artifacts must be labeled. A source build or cross-compiled artifact is not Windows/macOS release evidence. Signing, hardened runtime, entitlements, notarization, stapling, bundle identifier, Windows installer choice, and supported architecture matrix remain release-planning decisions.

## 11. Proposed repository tree

The workspace currently contains specifications and agent instructions only. The following is the target scaffold, not a claim that these files already exist:

```text
Kbogochi/
├── package.json
├── vite.config.ts
├── vitest.config.ts
├── playwright.config.ts
├── tsconfig.json
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── AppBootstrapBoundary.tsx
│   │   ├── providers.tsx
│   │   └── router.tsx
│   ├── routes/
│   │   ├── __root.tsx
│   │   ├── index.tsx
│   │   ├── setup.tsx
│   │   ├── room.tsx
│   │   ├── training.tsx
│   │   ├── costume.tsx
│   │   └── settings.tsx
│   ├── features/
│   │   ├── setup/
│   │   ├── room/
│   │   ├── training/
│   │   ├── costume/
│   │   └── settings/
│   ├── application/
│   │   ├── bootstrap.ts
│   │   ├── persistTransition.ts
│   │   ├── resolveOnResume.ts
│   │   └── analyticsCoordinator.ts
│   ├── domain/
│   │   ├── model/
│   │   ├── appearance/
│   │   ├── care/
│   │   ├── drills/
│   │   │   └── catalog.ts
│   │   ├── activities/
│   │   ├── transitions/
│   │   ├── validation/
│   │   └── time/
│   ├── state/
│   │   ├── sessionStore.ts
│   │   └── uiStore.ts
│   ├── platform/
│   │   ├── NativePort.ts
│   │   ├── TauriNativeAdapter.ts
│   │   └── MemoryNativeAdapter.ts
│   ├── analytics/
│   │   ├── AnalyticsSink.ts
│   │   ├── NoopAnalyticsSink.ts
│   │   └── eventAllowList.ts
│   ├── ui/pixel/
│   │   ├── PixelViewport.tsx
│   │   ├── LayeredSprite.tsx
│   │   └── tokens.css
│   └── assets/
│       └── pixel/
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── capabilities/main.json
│   ├── icons/
│   ├── src/
│   │   ├── lib.rs
│   │   ├── commands.rs
│   │   ├── contract.rs
│   │   ├── lifecycle.rs
│   │   └── persistence/
│   │       ├── mod.rs
│   │       ├── atomic_write.rs
│   │       ├── migration.rs
│   │       ├── recovery.rs
│   │       └── validation.rs
│   └── tests/
│       ├── contract_fixtures.rs
│       ├── persistence.rs
│       └── recovery.rs
├── tests/
│   └── e2e/
│       ├── setup-room.spec.ts
│       ├── training-resume.spec.ts
│       └── analytics-consent.spec.ts
├── docs/
│   ├── agents/
│   ├── architecture/
│   │   └── technical-architecture.md
│   ├── contracts/
│   │   ├── save/
│   │   │   ├── v1.schema.json
│   │   │   └── fixtures/
│   │   └── ipc/
│   │       ├── v1.schema.json
│   │       └── fixtures/
│   ├── design/
│   │   └── asset-manifest.json
│   ├── product/
│   └── testing/
└── .github/workflows/
    ├── verify.yml
    └── release-candidate.yml
```

These locations are canonical across roles: QA owns `tests/e2e/**`, Designer owns `docs/design/asset-manifest.json`, and versioned save/IPC schemas plus shared fixtures live under `docs/contracts/**` with the specific contract owner recorded in the execution plan. Runtime code may generate or bundle derived indexes, but `e2e/**`, `src/assets/manifest.json`, and root `contracts/**` must not become competing authored sources.

## 12. Architecture decisions (ADR summary)

| ID | Decision | Rationale | Rejected alternatives |
|---|---|---|---|
| ADR-001 | Use a Tauri 2 modular monolith with a static React/Vite SPA and no backend. | Matches local-first/offline scope and minimizes operational surface. | Required web service, Electron, separate local daemon. |
| ADR-002 | Keep all game rules in pure TypeScript; keep durable/platform work in Rust. | Gives one authoritative simulation and keeps the native trust boundary small. | Duplicate formulas in both languages; Rust game engine for the prototype. |
| ADR-003 | Use TanStack Router for meaningful screens and component state for transient UI. | Preserves navigation/back behavior without turning every dialog into a route. | One giant screen state machine; routes for every picker/dialog. |
| ADR-004 | Use small Zustand stores for committed snapshots and UI coordination only. | Avoids prop drilling while keeping rule calculation testable outside the store. | Redux for prototype scale; React Context as a high-frequency mutable game store; Zustand actions containing game rules. |
| ADR-005 | Persist a versioned JSON envelope through purpose-built Rust commands with revision CAS, transition IDs, a bounded ledger with an explicit retry floor, atomic replacement, backup, and recovery. | One-pet data is small and inspectable, while CAS/idempotency and a non-replay fallback address the critical failure modes without promising indefinite deduplication. | `localStorage`; broad filesystem plugin; SQLite before relational/query needs exist; blind whole-file overwrite; silently replaying an evicted transition. |
| ADR-006 | Store UTC start/completion instants and resolve on bootstrap/resume without a background process. | Progress survives closure without daemon complexity. | Background timer/daemon; pausing while closed; local-time arithmetic. |
| ADR-007 | Persist planned activity outcome/version and an acknowledgement-capable receipt containing `definitionId` plus requested/effective deltas and capped keys. Present/acknowledge pending receipts before allowing Train, Eat, Play, Rest, or Costume mutation. | Catalog edits cannot alter in-flight work; capped results remain truthful; durable rewards and crash-safe presentation are separable; the all-mutation gate bounds normal pending-result topology. | Raw outcome-only receipt; allow unrelated save changes while a result is pending; recompute from latest catalog; rely only on an in-memory flag. |
| ADR-008 | Use checked-in JSON Schema and shared fixtures as the cross-language shape contract. | Makes drift observable without pretending gameplay rules belong to Rust. | Hand-maintained unrelated interfaces with no fixtures; code generation as a prototype prerequisite. Code generation may be adopted later if stable and simple. |
| ADR-009 | Render semantic DOM at the Product Owner-approved fixed 320 × 288 logical size with integer CSS scaling and letterboxing. | Preserves crisp assets and accessible controls while implementing the approved baseline. | Fully fluid fractional layout; a monolithic canvas UI; independently scaling sprites. |
| ADR-010 | Compile/use a no-op analytics port until policy approval; never expose general network access. | Guarantees offline behavior and prevents pre-consent collection. | Bundled web analytics SDK; queue-before-consent; gameplay depending on analytics success. |
| ADR-011 | Use data catalogs and asset manifests with stable IDs/versions. | New drills and cosmetics can be added without component or simulation rewrites. | Per-drill components and switch statements; filenames as implicit appearance contracts. |
| ADR-012 | Separate frontend workflow automation from actual packaged-platform evidence. | Browser automation cannot prove native install, persistence paths, signing, or OS replacement semantics. | Treating Playwright-in-browser or a source build as Windows/macOS release verification. |

## 13. Risks, governed decisions, and required owners

D-08, D-09, and D-10 are approved reversible technical defaults. G1 now depends on consuming them in canonical `docs/contracts/**` artifacts and test designs, not on re-approving them; this architecture does not invent substitutes.

| Product decision | Canonical approval record | Architecture dependency |
|---|---|---|
| D-08 contract bounds | `.omc/decisions/D-08-contract-bounds.md` | Approved reversible name policy; save byte limit; every string/list/map; receipt capacity; valid/invalid boundary fixtures |
| D-09 single writer | `.omc/decisions/D-09-single-writer.md` | G1 mechanism/failure/test design; G2 automated two-process proof; G7 Windows/macOS release-candidate evidence |
| D-10 receipt/ledger retention | `.omc/decisions/D-10-receipt-ledger-retention.md` | All-save-mutation pending-result gate/order; acknowledged-receipt eviction; ledger capacity, retry floor/horizon, and expired-retry UX |

| Risk/open decision | Impact | Required owner/action |
|---|---|---|
| D-01 drill durations, gains, costs, caps, and numeric care effects are not approved. | Domain APIs and the D-02-approved hybrid topology can be built, but playable/balanced values cannot be finalized. | Head Manager obtains D-01 values; Frontend records them as versioned data. |
| Atomic replace/backup semantics differ on Windows and macOS. | Incorrect assumptions can cause loss or false recovery. | Rust owner implements fault injection and actual-platform tests before persistence gate. |
| D-09 single-writer enforcement may be incomplete or platform-specific. | Competing processes can corrupt or overwrite revisions despite an in-process mutex. | G1 freezes mechanism/test design; Rust supplies automated proof at G2; QA repeats the two-process test on target-platform candidates at G7. |
| Completion display cannot be atomically coupled to a disk commit. | A crash before acknowledgement may replay the pending result. | Use receipt/ack semantics documented above; QA verifies no reward duplication and no replay after acknowledgement. |
| JSON Schema, TypeScript, and Rust types may drift. | Saves may validate differently across the boundary. | Shared fixture suite runs in both toolchains on every change; contract changes require owner review. |
| Analytics provider, retention, endpoint, privacy copy, and consent UI are open. | Network code cannot safely ship yet. | Keep no-op/no-network implementation until user-approved policy and security review. |
| Bundle ID, product casing, icons, installer format, target architectures, certificates, and notarization are open. | Signed public release cannot be claimed. | Head Manager/user decide; Rust owner documents unsigned prototype status meanwhile. |
| Fractional OS display scaling can defeat exact physical-pixel mapping. | Some displays may look less uniform despite integer CSS scaling. | Designer defines supported matrix; QA captures Windows/macOS evidence and frontend tunes fallbacks. |
| System clock can be changed deliberately. | Users can accelerate or delay local progress. | Accepted prototype non-goal; revisit only if monetization/competition changes threat model. |
| D-08 save/name/schema limits may drift between validators. | Inconsistent bounds can reject valid content or let unsafe input cross one side of the boundary. | Rust publishes the recorded constants in canonical schemas/fixtures; Frontend consumes them and QA checks both validators at every boundary. |
| D-10 receipt or 64-entry ledger eviction may be implemented unsafely. | Unsafe eviction can lose a result, overstate retry guarantees, or duplicate an immediate mutation. | Enforce the pending-receipt gate, pinned-entry rule, explicit retry floor, and expired-retry no-replay fallback from the decision record. |

## 14. Implementation gate

Before G1 closes and repository scaffolding proceeds, the Head Manager and independent verifier must confirm that the approved records are reflected in canonical contracts and test designs for:

1. this TypeScript/Rust ownership boundary;
2. the `load_save` / `commit_transition` / explicit-reset command model;
3. D-10 all-mutation receipt gating, presentation/acknowledgement, retention, and 64-entry retry-horizon behavior;
4. v1 bounds in `.omc/decisions/D-08-contract-bounds.md` and the D-09 G1 mechanism/failure/test design (with runtime proof explicitly deferred to G2/G7);
5. the designer's integer-scale/window matrix;
6. whether analytics remains a compiled no-op for the first playable build.

Once these G1 artifacts pass independent recheck, the frontend and Rust owners can work in parallel against the shared schemas and fixtures. Neither side should create a second source of gameplay rules, and no release milestone closes without independent QA evidence.
