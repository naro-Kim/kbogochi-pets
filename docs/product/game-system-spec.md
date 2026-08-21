# Kbogochi Pets — First Prototype Game-System Specification

## 1. Contract status and authority

- **Version:** 0.1-symbolic
- **Date:** 2026-08-21
- **Status:** Contract-authoring-ready; D-08/D-09/D-10 approved as reversible technical defaults; D-01/D-02 balance remains symbolic; implementation freeze still requires canonical Stage 1 artifacts and independent G1 recheck
- **Rules owner:** Frontend & Gameplay Engineer, in framework-independent TypeScript
- **Persistence owner:** Tauri/Rust Platform Engineer, for transport shape, validation, durable commit, recovery, and revision control only
- **Independent verifier:** QA & Release Verifier

This is the authoritative gameplay-behavior contract for the first prototype. The Product Owner has approved the 320 × 288 logical canvas and hybrid care topology: Eat is immediate, Play and Rest are timed, and Costume is an untimed persisted appearance change. Rust must not reproduce ability, condition, eligibility, clamping, duration, or care formulas. The exact JSON/save and IPC representations are defined under `docs/contracts/**` with shared fixtures.

## 2. Core state model

The implementation should use branded identifiers, strict UTC instants, bounded numeric values, and tagged unions. Field names below are normative unless the domain/save contract records a versioned change.

```ts
type PetId = Brand<string, "PetId">;
type ActivityId = Brand<string, "ActivityId">;
type TransitionId = Brand<string, "TransitionId">;
type DefinitionId = Brand<string, "DefinitionId">;
type UtcInstant = Brand<string, "UtcInstant">; // strict RFC 3339 normalized to Z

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

interface Appearance {
  bodyPresetId: string;
  bodyTypeId: string;
  colorId: string;
  hairId: string;
  faceId: string;
  eyesId: string;
  lipsId: string;
  costumeSlots: Record<string, string | null>;
}

interface Conditions {
  health: number;
  mood: number;
  energy: number;
}

interface Abilities {
  pitching: {
    velocity: number;
    control: number;
    movement: number;
    pitcherFielding: number;
    pitchingStamina: number;
  };
  positionPlayer: {
    contact: number;
    power: number;
    fielding: number;
    throwing: number;
    speed: number;
  };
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

interface ActivityOutcome {
  abilityDeltas: Partial<Record<AbilityKey, number>>;
  conditionDeltas: Partial<Record<ConditionKey, number>>;
  presentationId: string;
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

This `CompletionReceipt` shape is authoritative over any earlier architecture example: `definitionId`, `outcome.requested`, `appliedAbilityDeltas`, `appliedConditionDeltas`, and `cappedKeys` are required. `AppliedOutcome` records effective deltas after bounds, so the result UI can truthfully explain capped gains. The saved activity stores its planned outcome at start; later catalog edits cannot alter it. A shared valid capped-result fixture must live under `docs/contracts/**` and pass both TypeScript and Rust validators.

## 3. State invariants

1. There is zero or one pet and zero or one active timed activity.
2. A pet has all three conditions and all ten abilities; neither ability track is optional or exclusive.
3. All condition and ability values are finite integers within their approved bounds.
4. Appearance references stable manifest IDs; every required base category is non-null after pet creation.
5. `startedAt` and `completesAt` are strict normalized UTC instants, with `completesAt >= startedAt`.
6. An active activity is unresolved; a completion receipt is terminal. The same activity ID cannot exist as active and completed simultaneously.
7. An activity ID has at most one receipt. An acknowledged receipt remains terminal and cannot become pending again.
8. Training, Play, and Rest all occupy the single active-activity slot.
9. Eat is not a timed activity and is unavailable whenever the active slot is occupied.
10. Costume inspection and status/ability inspection never mutate or occupy the activity slot; a confirmed Costume change is a save mutation that preserves any active activity.
11. Every mutation crosses persistence as one complete proposed transition with a stable transition ID.
12. Only the committed native snapshot becomes authoritative UI state.
13. While any receipt is unacknowledged, every save-mutating Train, Eat, Play, Rest, or Costume action is rejected with `completion-receipt-pending`; acknowledgement, status, recovery, and navigation remain available.

## 4. Conditions and abilities

### Shared conditions

| Key | Meaning in prototype | UI obligation |
|---|---|---|
| `health` | Physical readiness/wellbeing, not a medical or injury simulation | Always visible in room footer |
| `mood` | Emotional engagement/cheerfulness | Always visible in room footer |
| `energy` | Available exertion/readiness for timed activity | Always visible in room footer |

The prototype has no passive decay while closed. Conditions change only through a committed activity/care outcome. This keeps elapsed-time resolution deterministic and avoids adding an unapproved survival-pressure loop.

### Pitching track

| Key | Meaning |
|---|---|
| `velocity` | Pitch speed potential |
| `control` | Ability to locate pitches |
| `movement` | Pitch break/action |
| `pitcherFielding` | Fielding from the pitching role |
| `pitchingStamina` | Capacity to sustain pitching work |

### Position-player track

| Key | Meaning |
|---|---|
| `contact` | Bat-to-ball consistency |
| `power` | Extra-base impact potential |
| `fielding` | General defensive skill |
| `throwing` | Position-player arm skill |
| `speed` | Running and movement ability |

All ten abilities coexist. Drill outcomes may affect either or both tracks. No route, selector, schema, or transition may introduce a permanent `role: pitcher | positionPlayer` lock.

## 5. Symbolic balance contract — pending approval

Every identifier in this section is a named configuration constant, not an approved numeric value. **D-01 and D-02 must be approved before these symbols receive release values.** Tests may bind them to clearly labelled fixture numbers.

### Bounds and initialization — D-01

```text
CONDITION_MIN
CONDITION_MAX
ABILITY_MIN
ABILITY_MAX
INITIAL_HEALTH
INITIAL_MOOD
INITIAL_ENERGY
INITIAL_PITCHING_ABILITY[each pitching key]
INITIAL_POSITION_ABILITY[each position-player key]
```

Required relationships after approval:

```text
CONDITION_MIN <= INITIAL_HEALTH, INITIAL_MOOD, INITIAL_ENERGY <= CONDITION_MAX
ABILITY_MIN <= every initial ability <= ABILITY_MAX
```

Pet-name limits do not belong to D-01. Approved D-08 is the sole name/schema authority and supplies the exact rules in §10.

### Training constants — D-01

```text
BULLPEN_DURATION
BULLPEN_MIN_HEALTH
BULLPEN_MIN_ENERGY
BULLPEN_VELOCITY_GAIN
BULLPEN_CONTROL_GAIN
BULLPEN_MOVEMENT_GAIN
BULLPEN_PITCHING_STAMINA_GAIN
BULLPEN_HEALTH_COST
BULLPEN_MOOD_DELTA
BULLPEN_ENERGY_COST

TEE_DURATION
TEE_MIN_HEALTH
TEE_MIN_ENERGY
TEE_CONTACT_GAIN
TEE_POWER_GAIN
TEE_THROWING_DELTA
TEE_HEALTH_COST
TEE_MOOD_DELTA
TEE_ENERGY_COST

FUNGO_DURATION
FUNGO_MIN_HEALTH
FUNGO_MIN_ENERGY
FUNGO_PITCHER_FIELDING_GAIN
FUNGO_FIELDING_GAIN
FUNGO_THROWING_GAIN
FUNGO_SPEED_GAIN
FUNGO_HEALTH_COST
FUNGO_MOOD_DELTA
FUNGO_ENERGY_COST

CONDITIONING_DURATION
CONDITIONING_MIN_HEALTH
CONDITIONING_MIN_ENERGY
CONDITIONING_PITCHING_STAMINA_GAIN
CONDITIONING_SPEED_GAIN
CONDITIONING_HEALTH_DELTA
CONDITIONING_MOOD_DELTA
CONDITIONING_ENERGY_DELTA
```

`*_GAIN` is positive, `*_COST` is applied as a negative delta, and `*_DELTA` may be negative, zero, or positive when approved. Conditioning's intended topology is physical readiness plus stamina/speed support; whether it restores health/energy or consumes some energy remains explicitly pending D-01.

### Care effect constants — D-01/D-02

```text
EAT_HEALTH_DELTA
EAT_MOOD_DELTA
EAT_ENERGY_DELTA

PLAY_DURATION
PLAY_MIN_HEALTH
PLAY_MIN_ENERGY
PLAY_HEALTH_DELTA
PLAY_MOOD_DELTA
PLAY_ENERGY_DELTA

REST_DURATION
REST_HEALTH_DELTA
REST_MOOD_DELTA
REST_ENERGY_DELTA
```

Approved hybrid topology; only values, thresholds, durations, and presentation depth are **pending approval**:

- Eat is immediate and primarily restores energy, with exact health/mood effects pending.
- Play is timed and mood-focused, with exact energy/health effects pending.
- Rest is timed and restorative, with exact health/mood/energy effects pending.
- Costume changes appearance only; it has no stats, inventory, cost, or timed effect.

## 6. Four-drill data schema

```ts
type DrillId =
  | "bullpen-pitching"
  | "tee-batting"
  | "fungo-drill"
  | "conditioning";

type DrillCategory = "pitching" | "batting" | "fielding" | "conditioning";

interface DrillDefinition {
  id: DrillId;
  definitionVersion: number;
  category: DrillCategory;
  titleMessageId: string;
  descriptionMessageId: string;
  iconAssetId: string;
  activePresentationId: string;
  resultPresentationId: string;
  durationMs: BalanceSymbol;
  eligibility: {
    minConditions: Partial<Record<ConditionKey, BalanceSymbol>>;
  };
  outcome: {
    abilityDeltas: Partial<Record<AbilityKey, BalanceSymbol>>;
    conditionDeltas: Partial<Record<ConditionKey, BalanceSymbol>>;
  };
}
```

Components iterate the catalog and must not switch on a drill ID to calculate rules. Message and asset IDs affect presentation only. `definitionVersion` changes whenever duration, eligibility, or outcome meaning changes.

### Required v1 records

| ID / category | Ability symbols | Condition symbols | Intended player understanding |
|---|---|---|---|
| `bullpen-pitching` / `pitching` | velocity, control, movement, pitching stamina gains | health cost, mood delta, energy cost | Focused pitching development |
| `tee-batting` / `batting` | contact and power gains; throwing delta reserved as zero unless approved otherwise | health cost, mood delta, energy cost | Focused hitting development |
| `fungo-drill` / `fielding` | pitcher fielding, fielding, throwing, and speed gains | health cost, mood delta, energy cost | Defensive work useful to both tracks |
| `conditioning` / `conditioning` | pitching stamina and speed gains | health, mood, and energy deltas pending sign approval | General readiness and endurance support |

The table fixes data shape and semantic focus, not magnitude. A symbol explicitly approved as zero may remain in fixture/schema data for auditability or be omitted from the sparse outcome map.

## 7. Timed care and training model

### Activity lifecycle

```text
Idle
  -> StartRequested
  -> Active (only after durable commit)
  -> ReadyToResolve (derived when now >= completesAt)
  -> ResolveRequested
  -> ResultPendingAcknowledgement (only after durable commit)
  -> Acknowledged (only after durable acknowledgement commit)
```

`StartRequested`, `ReadyToResolve`, and `ResolveRequested` are application states, not extra persisted activity statuses. Persisted truth is the presence of an active activity and/or an unacknowledged receipt.

### Start algorithm

Given committed state `S`, a definition `D`, injected UTC instant `now`, stable `activityId`, and stable `transitionId`:

1. Reject if `S.pet` is null.
2. Reject if `S.activeActivity` is non-null.
3. Reject with `completion-receipt-pending` if any receipt is unacknowledged.
4. Evaluate D's eligibility against the committed condition snapshot.
5. Calculate and bound `plannedOutcome` using D's current approved version.
6. Set `startedAt = now` and `completesAt = now + D.durationMs`, normalized to UTC `Z`.
7. Propose a state containing the complete activity.
8. Commit with expected revision and transition ID. Only the committed response makes it visible as active.

### Inspection and resolution algorithm

Given committed state `S` and injected `now`:

- No active activity: return `none`.
- `now < completesAt`: return `pending` and derive `remainingMs = max(0, completesAt - now)`.
- `now >= completesAt`: return `ready`.

Resolution of a ready activity:

1. Require the persisted matching activity ID and no existing receipt for it.
2. Add each planned delta to the relevant current value, clamp once to approved bounds, and record requested/effective deltas plus capped keys.
3. Remove the active activity and add one unacknowledged receipt in the same proposed state.
4. Commit with the same stable resolve transition ID for every retry.
5. Present only the committed or already-committed receipt.

Backward clock movement does not resolve an activity and cannot create negative remaining time. Daylight-saving changes are irrelevant because persisted comparison uses UTC. System-clock tamper prevention is out of scope.

### Action availability

| Action | Idle, no pending receipt | Timed activity active | Unacknowledged receipt exists | Read-only recovery state |
|---|---:|---:|---:|---:|
| Train / start drill | Available if eligible | Unavailable: `activity-active` | Unavailable: `completion-receipt-pending` | Unavailable: `save-read-only` |
| Eat | Available if care eligibility passes | Unavailable: `activity-active` | Unavailable: `completion-receipt-pending` | Unavailable: `save-read-only` |
| Play | Available if eligible | Unavailable: `activity-active` | Unavailable: `completion-receipt-pending` | Unavailable: `save-read-only` |
| Rest | Available | Unavailable: `activity-active` | Unavailable: `completion-receipt-pending` | Unavailable: `save-read-only` |
| Costume change | Available | Available | Unavailable: `completion-receipt-pending` | Inspect only; mutation unavailable |
| Status / ability detail | Available | Available | Available | Available when a valid snapshot can be shown |

Immediate Eat is one durable transition with a stable transition ID. Play and Rest use the full timed lifecycle, planned outcome, and receipt semantics. No action begins from optimistic UI state.

Eat creates no timed activity and no completion receipt. A committed Costume transition changes only `appearance`; a transition that also changes any condition or ability is invalid. Costume may commit while an activity is active without modifying that activity.

Approved D-10 requires an unacknowledged receipt to block every save-mutating Train, Eat, Play, Rest, and Costume action. Receipt presentation precedes normal room interaction. A normal state contains at most one unacknowledged receipt; recovery-only multiples are presented by oldest `resolvedAt`, then `activityId`, and acknowledged one at a time. No unacknowledged receipt may be evicted.

## 8. Transition results and domain errors

Every pure transition returns either a proposal or a typed error. Minimum errors:

```text
pet-missing
name-invalid
appearance-invalid
activity-active
activity-missing
activity-id-mismatch
activity-not-complete
activity-already-resolved
eligibility-health
eligibility-energy
definition-missing
definition-version-invalid
timestamp-invalid
timestamp-order-invalid
numeric-bound-invalid
completion-receipt-pending
receipt-capacity
ledger-capacity
retryHorizonExceeded
save-read-only
```

The UI maps each error to a clear message and recovery action. It must not parse free-form Rust error strings to make gameplay decisions.

## 9. Exactly-once and acknowledgement contract

- Activity completion has exactly-once **durable state effects**, not exactly-once pixels.
- The resolve proposal removes the active activity, applies effective deltas, and adds its receipt atomically.
- Rust structurally checks the active activity precondition, expected revision, transition ledger, receipt relationship, and schema bounds.
- A lost response is retried with the same transition ID. `alreadyCommitted` returns the historical committed snapshot only while its record remains in the approved 64-entry ledger.
- When the transition record is absent and the retry predates the retained ledger floor, Rust returns `retryHorizonExceeded` with the latest authoritative snapshot and performs no mutation. The application reloads and checks operation-specific durable postconditions. It never automatically replays an uncertain immediate Eat or Costume mutation.
- Relaunch after resolve commit but before acknowledgement shows the same pending receipt again. This is expected and does not reapply deltas.
- Acknowledgement is a separate durable transition. After it commits, that receipt cannot be presented as pending again.
- Analytics is downstream of the committed transition and cannot initiate or repeat resolution.

## 10. Validation and persistence-facing limits

Approved D-08 is the sole authority for pet-name and schema bounds. The contract must enforce:

- pet names normalized to Unicode NFC with outer whitespace trimmed, containing 1–20 Unicode grapheme clusters and at most 80 UTF-8 bytes;
- names containing Unicode letters/numbers plus only a single internal ASCII space, hyphen, or apostrophe; reject leading/trailing/repeated separators, controls, line breaks, bidi controls, and invisible format characters;
- stable IDs of 1–64 ASCII characters matching `[a-z0-9][a-z0-9._-]{0,63}` and presentation/message IDs of at most 128 characters in the same safe alphabet;
- save envelope at most 1 MiB and JSON depth at most 16, with unknown current-schema properties rejected unless declared forward-compatible;
- at most 16 known costume slots, sparse outcome maps limited to 10 ability and 3 condition keys, and at most 13 unique known capped keys;
- finite integer conditions/abilities within bounds;
- strict UTC timestamps with explicit offset normalized to `Z`;
- `completesAt >= startedAt` and no impossible active/receipt overlap;
- zero/one pet, zero/one active activity, at most 20 completion receipts, and at most 64 commit-ledger entries under D-10;
- if D-05 later enables it, a separate consented analytics queue of at most 100 events; no such queue exists before consent/provider approval;
- current known schema/definition versions;
- no NaN, infinity, ambient random outcome, or unserializable value.

Approved D-09 requires the native contract at G1 to specify a reviewed Tauri-compatible single-instance writer, typed fatal/read-only ownership failure, in-process operation serialization, CAS, and stable transition IDs. G2 provides the implemented two-process harness proof; G7 repeats launch behavior on actual Windows and macOS. G1 does not require runtime proof before code exists.

Approved D-10 evicts oldest acknowledged receipts by `resolvedAt`, then `activityId`, before appending, and never evicts unacknowledged receipts. Ledger entries required by an active activity or unacknowledged receipt are pinned; oldest unpinned entries are evicted to remain at 64. If no safe candidate exists, return typed capacity error without mutation. Ledger eviction advances the retry floor used by `retryHorizonExceeded`.

TypeScript validates gameplay meaning before IPC. Rust independently validates untrusted shape, size, versions, structural transition preconditions, and current-schema limits before writing.

The canonical cross-role locations are:

- `docs/contracts/**` for save/IPC schemas, contract documentation, and shared valid/invalid fixtures;
- `docs/design/asset-manifest.json` for the authoritative design asset manifest;
- `tests/e2e/**` for end-to-end workflow tests and QA-owned scenarios.

No consumer may introduce root `contracts/**`, `src/assets/manifest.json`, or `e2e/**` as a competing source of truth.

## 11. Required deterministic test vectors

1. Create a valid pet with all appearance slots, conditions, and both tracks.
2. Reject missing/invalid name and every missing/unknown required appearance ID.
3. Catalog contains exactly the four unique stable IDs and each satisfies the drill schema.
4. Each drill produces its declared symbolic outcome under a fixed approved/fixture balance table.
5. Start at a fixed instant produces exact normalized `startedAt` and `completesAt`.
6. A second Train, Play, or Rest start while active returns `activity-active` without mutation.
7. Eat while active returns `activity-active`; Costume/status availability remains true.
8. One millisecond before completion remains pending; equality and one millisecond after are ready.
9. Backward `now` remains pending and yields non-negative display remaining time.
10. Resolution applies every effective delta once, records capped keys, clears active activity, and creates one pending receipt.
11. Repeating resolve with the same transition ID returns the committed outcome/no-op; a different stale transition conflicts at persistence.
12. Crash/relaunch after resolution commit but before acknowledgement re-presents one receipt without changing values.
13. Acknowledgement persists; a later relaunch does not re-present that receipt.
14. A catalog version change after activity start does not change the stored planned outcome.
15. Immediate Eat and timed Play/Rest follow their respective action and commit models.
16. Round-trip state preserves all three conditions, all ten abilities, appearance, activity, and receipts.
17. Immediate Eat commits its effective condition delta, creates no activity/receipt, and survives reload.
18. Timed Play and Rest each resolve to exactly one authoritative receipt with `definitionId`, requested/effective deltas, and capped keys.
19. Costume commits during idle and active states, survives reload, preserves the active activity, and changes no condition/ability.
20. Failed first save retains the complete draft; Retry uses that draft and enters Room only after commit.
21. Stale revision reloads and re-evaluates; lost-response retry reuses the original transition ID.
22. D-08 fixtures cover every approved exact name, string, list, file, ledger, receipt, identifier, nesting, and unknown-property boundary.
23. D-09's G1 contract defines the mechanism/harness; G2 executes a real two-process scenario, not two calls inside one process; G7 repeats it on both target platforms.
24. The authoritative capped-result fixture round-trips exactly; every mutation returns `completion-receipt-pending` while a receipt is pending; D-10's 20/64 bounds, pinned eviction, oldest-first recovery order, retained retry, and `retryHorizonExceeded` paths are tested.

Tests must use injected clocks, fixed IDs, explicit symbolic fixture values, and no wall-clock sleep.

## 12. Game-system acceptance criteria

- **GS-AC-01:** One valid pet state always contains the full appearance contract, three conditions, and both five-stat tracks.
- **GS-AC-02:** The four-drill catalog is versioned data and each record has a duration, eligibility rule, planned signed deltas, and presentation IDs.
- **GS-AC-03:** All action-availability combinations match the matrix, with one typed reason for every rejection.
- **GS-AC-04:** Training, Play, and Rest share the one-active timed model; Eat is immediate; Costume/status do not occupy the slot.
- **GS-AC-05:** Strict UTC equality resolves and pre-completion does not; closing the process does not change the calculation.
- **GS-AC-06:** Bounds are applied deterministically once and the receipt reports requested versus effective deltas.
- **GS-AC-07:** Completion effects are durably applied once across retry, duplicate resume, and crash/relaunch boundaries.
- **GS-AC-08:** A result can reappear only while its receipt remains unacknowledged and never reapplies its outcome.
- **GS-AC-09:** No Rust module, React component, Zustand store, or analytics adapter owns a competing game formula.
- **GS-AC-10:** All D-01/D-02 constants remain symbolic or fixture-labelled until their approval record is supplied.
- **GS-AC-11:** Eat durably applies its approved immediate effective deltas without an activity or receipt; Play and Rest resolve through timed activities and authoritative receipts.
- **GS-AC-12:** Costume persists during idle and active states, preserves the active activity, and changes no condition or ability.
- **GS-AC-13:** First-save failure retains the draft; stale revision reloads/re-evaluates; lost-response retry reuses one transition ID. Retained entries return `alreadyCommitted`; evicted entries return `retryHorizonExceeded` with reload/no mutation and no automatic uncertain Eat/Costume replay.
- **GS-AC-14:** TypeScript and Rust agree at every approved D-08 name/schema boundary through shared `docs/contracts/**` fixtures.
- **GS-AC-15:** D-09's mechanism and executable test contract pass G1 review; one-writer behavior passes a two-process harness at G2 and actual Windows/macOS repetition at G7.
- **GS-AC-16:** D-10 blocks Train/Eat/Play/Rest/Costume mutation with `completion-receipt-pending`; applies oldest-first acknowledgement; preserves unacknowledged receipts and pinned entries; enforces 20/64 retention and the bounded retry horizon.

## 13. Remaining product decisions and approved technical defaults

1. Approve condition/ability numeric bounds, starting values, durations, gains/costs, thresholds, and progression curve (D-01); D-01 has no authority over name/schema limits.
2. Approve numeric care effects, thresholds, durations, and presentation depth within the approved hybrid topology (D-02).
3. Decide whether Conditioning restores shared readiness, consumes energy like other training, or combines both; then approve its signed deltas (D-01).
4. D-08 is approved and is the sole authority for name/schema bounds; publish its exact machine schemas and fixtures.
5. D-09 is approved; publish its mechanism and two-process test contract at G1, then collect runtime evidence at G2/G7.
6. D-10 is approved; publish exact receipt/ledger schemas, capped-result fixture, mutation gate, retention, retry floor, and `retryHorizonExceeded` response.

D-01/D-02 numeric balance remains symbolic. D-08/D-09/D-10 require no further approval unless materially revised. Stage 2 remains blocked only until the canonical Stage 1 contracts, fixtures, design/QA artifacts, and independent G1 recheck exist; teams must not describe fixture balance as final or claim implementation freeze before that evidence.
