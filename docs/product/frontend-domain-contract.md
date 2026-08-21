# Kbogochi Pets — Frontend Domain Contract

- **Contract version:** `0.1.1-stage-1`
- **Status:** Frontend accepts canonical save schema `1` and IPC contract `1`
  through the adapter mapping in §6; no product implementation is authorized
  by this document.
- **Semantic owner:** Frontend & Gameplay Engineer
- **Machine-contract custodian:** Tauri/Rust Platform Engineer (`docs/contracts/**` only)
- **Review required:** QA & Release Verifier, then Head Manager reconciliation
- **Authorities:** `docs/product/game-system-spec.md`, D-02, D-08, D-10, and `docs/architecture/technical-architecture.md`

This document defines gameplay meaning in TypeScript terms. It deliberately does
not define JSON Schema, IPC wire syntax, Rust types, package files, or source
code. Rust must publish the accepted, versioned machine contract and fixtures
under `docs/contracts/**`; that publication must preserve these semantics or
return a concrete mismatch for resolution. Frontend reviewed and acknowledged
the published v1 machine contract on 2026-08-21. The semantic contract remains
the authority for game rules; the canonical v1 files remain the authority for
serialized shape.

## 1. TypeScript-semantic vocabulary

```ts
type Brand<T, Name extends string> = T & { readonly __brand: Name };

type PetId = Brand<string, "PetId">;
type ActivityId = Brand<string, "ActivityId">;
type TransitionId = Brand<string, "TransitionId">;
type DefinitionId = Brand<string, "DefinitionId">;
type PresentationId = Brand<string, "PresentationId">;
type AssetId = Brand<string, "AssetId">;
type UtcInstant = Brand<string, "UtcInstant">; // strict RFC 3339, normalized to Z
type Revision = Brand<number, "Revision">; // non-negative safe integer
type SchemaVersion = Brand<number, "SchemaVersion">;
type BalanceSymbol = Brand<string, "BalanceSymbol">;

type ConditionKey = "health" | "mood" | "energy";
type PitchingAbilityKey =
  | "velocity"
  | "control"
  | "movement"
  | "pitcherFielding"
  | "pitchingStamina";
type PositionAbilityKey = "contact" | "power" | "fielding" | "throwing" | "speed";
type AbilityKey = PitchingAbilityKey | PositionAbilityKey;
type OutcomeKey = AbilityKey | ConditionKey;

type TimedActivityKind = "training" | "play" | "rest";
type DrillId =
  | "bullpen-pitching"
  | "tee-batting"
  | "fungo-drill"
  | "conditioning";
type DrillCategory = "pitching" | "batting" | "fielding" | "conditioning";
type CareDefinitionId = "care-eat" | "care-play" | "care-rest";
type TransitionKind =
  | "createPet"
  | "updateAppearance"
  | "startActivity"
  | "resolveActivity"
  | "acknowledgeCompletion"
  | "applyImmediateCare";

type SparseDeltas<K extends string> = Partial<Record<K, number>>;

interface Conditions {
  health: number;
  mood: number;
  energy: number;
}

interface Abilities {
  pitching: Record<PitchingAbilityKey, number>;
  positionPlayer: Record<PositionAbilityKey, number>;
}

interface Appearance {
  bodyPresetId: AssetId;
  bodyTypeId: AssetId;
  colorId: AssetId;
  hairId: AssetId;
  faceId: AssetId;
  eyesId: AssetId;
  lipsId: AssetId;
  costumeSlots: Partial<Record<CostumeSlotId, AssetId | null>>;
}
type CostumeSlotId = AssetId;

interface Pet {
  id: PetId;
  name: string; // D-08 normalized value, never raw draft input
  appearance: Appearance;
  conditions: Conditions;
  abilities: Abilities;
}

interface ActivityOutcome {
  abilityDeltas: SparseDeltas<AbilityKey>;
  conditionDeltas: SparseDeltas<ConditionKey>;
  presentationId: PresentationId;
}

interface TimedActivity {
  id: ActivityId;
  kind: TimedActivityKind;
  definitionId: DefinitionId;
  definitionVersion: number;
  startedAt: UtcInstant;
  completesAt: UtcInstant;
  plannedOutcome: ActivityOutcome;
}

interface AppliedOutcome {
  requested: ActivityOutcome;
  appliedAbilityDeltas: SparseDeltas<AbilityKey>;
  appliedConditionDeltas: SparseDeltas<ConditionKey>;
  cappedKeys: OutcomeKey[];
}

interface CompletionReceipt {
  activityId: ActivityId;
  definitionId: DefinitionId;
  resolvedAt: UtcInstant;
  outcome: AppliedOutcome;
  acknowledgedAt: UtcInstant | null;
}

interface GameState {
  pet: Pet | null;
  activeActivity: TimedActivity | null;
  completionReceipts: CompletionReceipt[];
}

interface CommitLedgerEntry {
  transitionId: TransitionId;
  transitionKind: TransitionKind;
  revision: Revision;
  subjectActivityId?: ActivityId;
  pinned: boolean;
}

interface SaveSnapshot {
  schemaVersion: SchemaVersion;
  revision: Revision;
  ledgerFloorRevision: Revision;
  game: GameState;
  commitLedger: CommitLedgerEntry[];
}
```

`CommitLedgerEntry` and `SaveSnapshot` are semantic projections used to explain
retry behavior. They are not wire declarations. Canonical v1 additionally
requires native metadata including `writtenAt`, `requestDigest`, the retained
`committed` result, required-nullable `subjectActivityId`, and wire field `kind`.
The adapter preserves and validates that metadata; gameplay code does not
construct or rewrite the ledger.

`CompletionReceipt` and `AppliedOutcome` above are authoritative semantic
shapes. `requested` preserves the outcome planned at start; the two `applied*`
maps record the actual bounded deltas; and `cappedKeys` reports every key whose
effective result differed because a bound was reached. A receipt must retain
`definitionId`, even when a catalog definition is later edited or removed.

`ActivityOutcome` is sparse but only known keys may be present. Omitted keys
mean a zero requested/effective delta; values are finite integers. Its
`presentationId` is required and is a presentation identifier, not a rule.

## 2. States, commands, and exact domain errors

Persisted truth is a snapshot, not a UI phase. The application derives phases
from it and the injected UTC `now`:

```ts
type DerivedActivityState =
  | { tag: "no-pet" }
  | { tag: "idle" }
  | { tag: "active"; activity: TimedActivity; remainingMs: number }
  | { tag: "ready-to-resolve"; activity: TimedActivity }
  | { tag: "receipt-pending"; receipt: CompletionReceipt };

type DomainError =
  | { code: "pet-missing" }
  | { code: "name-invalid" }
  | { code: "appearance-invalid" }
  | { code: "activity-active"; activityId: ActivityId }
  | { code: "activity-missing" }
  | { code: "activity-id-mismatch"; expected: ActivityId; actual: ActivityId }
  | { code: "activity-not-complete"; completesAt: UtcInstant }
  | { code: "activity-already-resolved"; activityId: ActivityId }
  | { code: "completion-receipt-pending"; receiptActivityId: ActivityId }
  | { code: "eligibility-health" }
  | { code: "eligibility-energy" }
  | { code: "definition-missing"; definitionId: DefinitionId }
  | { code: "definition-version-invalid"; definitionId: DefinitionId }
  | { code: "timestamp-invalid" }
  | { code: "timestamp-order-invalid" }
  | { code: "numeric-bound-invalid" }
  | { code: "receipt-capacity-exhausted" }
  | { code: "save-read-only" };
```

The exact pending-receipt reason is **`completion-receipt-pending`**. Whenever
one or more unacknowledged receipts exist, it blocks every save-mutating product
action: start Train, immediate Eat, start Play, start Rest, and Costume changes.
The UI may still allow status/ability inspection, result presentation,
acknowledgement, navigation, and read-only recovery. This D-10 rule overrides
the otherwise permitted active-activity Costume availability: during an active
activity with no pending receipt Costume is available; during any pending
receipt it is blocked with `completion-receipt-pending`.

```ts
type ProposedTransition = {
  transitionId: TransitionId;
  transitionKind: TransitionKind;
  expectedRevision: Revision;
  activeActivityId?: ActivityId;
  proposed: GameState;
};

type DomainResult =
  | { ok: true; proposal: ProposedTransition }
  | { ok: false; error: DomainError };
```

Pure commands use an injected strict UTC instant and a caller-created stable
transition ID:

```text
createPet(draft, transitionId) -> DomainResult
updateAppearance(snapshot, appearance, transitionId) -> DomainResult
startActivity(snapshot, definition, now, activityId, transitionId) -> DomainResult
inspectActivity(snapshot, now) -> DerivedActivityState
resolveActivity(snapshot, activityId, now, transitionId) -> DomainResult
acknowledgeCompletion(snapshot, activityId, now, transitionId) -> DomainResult
applyImmediateCare(snapshot, careDefinition, now, transitionId) -> DomainResult
```

`startActivity` covers drills and timed care. `applyImmediateCare` is only Eat.
No transition is visible as committed, and no result is presented as final,
until the native response supplies the authoritative snapshot.

## 3. State-machine and gameplay invariants

```text
No pet --create committed--> Idle
Idle --start Train | Play | Rest committed--> Active
Active --now < completesAt--> Active
Active --now >= completesAt, resolve committed--> Receipt pending
Receipt pending --acknowledge committed/alreadyCommitted--> Idle
```

`StartRequested`, `ResolveRequested`, and retrying are transient application
states only. A transition that fails, conflicts, or loses its response does not
advance persisted gameplay state. `now === completesAt` is ready to resolve;
`now < completesAt` remains active; backward time never creates a negative
remaining duration and never resolves an activity.

The frontend validator and transition planner enforce all of the following:

1. One snapshot contains zero or one pet and zero or one active timed activity.
2. A present pet has all three condition keys and all ten ability keys. Both
   ability tracks always coexist; no pitcher/position-player exclusivity exists.
3. Conditions and abilities are finite integers inside **symbolic D-01** bounds.
   This contract assigns no balance numbers.
4. A created pet has all seven required non-null base appearance IDs. Every
   appearance reference and costume key/value is a stable known manifest ID.
5. Training, Play, and Rest share the one active timed slot. Eat is immediate,
   has no activity/receipt, and is idle-only. Costume changes only appearance,
   never conditions, abilities, timing, activity identity, inventory, or money.
6. An active activity has strict normalized UTC endpoints with
   `completesAt >= startedAt`; its definition version and planned outcome are
   saved at start. Completion never reads ambient randomness or re-evaluates a
   newer catalog definition.
7. The same activity ID cannot be both active and receipted. There is at most one
   receipt per activity ID. An acknowledged receipt never becomes pending again.
8. A normal valid state has at most one pending receipt. Recovery may expose
   multiple structurally valid pending receipts; it must present them oldest
   `resolvedAt` first, then lexical `activityId`, and acknowledge one at a time.
9. No unacknowledged receipt is evicted. Acknowledged receipts may be evicted
   only by D-10 order/capacity rules. Invalid over-capacity or topology states
   are rejected or sent to typed recovery, never silently truncated.
10. Every mutation carries a new stable `transitionId`; every retry for that
    same attempt reuses exactly that ID and its original expected revision.
11. The revision is assigned by Rust on a successful durable commit. Frontend
    planning uses the last authoritative revision and reloads/re-evaluates on a
    `revisionConflict`; it never increments revisions speculatively.
12. Only committed/native-authoritative snapshots can update client state.

### D-10 retention and acknowledgement rules

`acknowledgeCompletion` is a distinct durable transition. Only a committed or
retained-ledger `alreadyCommitted` acknowledgement removes a receipt from
pending presentation. Closing the app or losing a response does not count as an
acknowledgement.

At most 20 receipts may be retained. Before adding a new terminal receipt,
remove only the oldest **acknowledged** receipts, sorting by `resolvedAt` and
then `activityId`, until the new count is at most 20. An unacknowledged receipt
is never an eviction candidate. A loaded state over capacity, or with more than
one pending receipt outside explicit recovery handling, is rejected or enters a
typed recovery flow rather than being silently trimmed.

At most 64 commit-ledger records may be retained. The records proving a current
active activity or an unacknowledged receipt are pinned and cannot be evicted
until their subject becomes terminal/acknowledged. Before recording another
transition, Rust removes the oldest unpinned record. If no unpinned record can
be safely removed, the commit returns a typed capacity failure and performs no
mutation. Eviction advances `ledgerFloorRevision`; it also ends the historical
`alreadyCommitted` guarantee for the evicted ID.

## 4. D-08 boundary contract

These are approved technical-default bounds. TypeScript validates semantic
meaning before IPC; Rust/schema validation repeats them at the machine boundary.
No frontend value below may be silently widened.

| Subject | Normative D-08 rule |
|---|---|
| Pet name normalization | Normalize Unicode NFC, then trim outer whitespace before validation/persistence. |
| Pet name length | 1–20 Unicode grapheme clusters and at most 80 UTF-8 bytes. |
| Pet name content | Unicode letters or decimal numbers; single internal ASCII space, `-`, or `'` only. Separators cannot lead, trail, or repeat. Reject controls, line breaks, bidi controls, invisible format characters. |
| Catalog/asset/entity IDs | 1–64 ASCII chars: `[a-z0-9][a-z0-9._-]{0,63}`. Generated UUID-like IDs are lowercased before validation. |
| Presentation/message IDs | Same safe ID alphabet, at most 128 ASCII chars. |
| Save size | Serialized gameplay save envelope is at most 1 MiB before deserialization/allocation. |
| Topology | Exactly zero/one pet and zero/one active activity. |
| Costume slots | At most 16 known keys. |
| Outcome maps | Only the ten ability and three condition keys. |
| Capped keys | At most 13 unique known outcome keys. |
| Receipts | At most 20, subject to D-10 non-eviction/presentation policy. |
| Commit ledger | At most 64, subject to D-10 pinning and retry-horizon policy. |
| Analytics queue | At most 100 events; unavailable unless separately approved by D-05. |
| Object shape | JSON nesting depth at most 16; reject unknown current-schema properties unless explicitly forward-compatible. |
| Time | Strict RFC 3339 with explicit offset; normalize accepted values to `Z`. Reject malformed or out-of-order instants. |

D-08, not D-01, owns name and serialization bounds. D-01 remains the only
authority for balance values, initial values, eligibility thresholds, durations,
and numeric condition/ability ranges. Such values remain named symbols here.

## 5. Activity and care definitions

```ts
interface DrillDefinition {
  id: DrillId;
  definitionVersion: number;
  category: DrillCategory;
  titleMessageId: PresentationId;
  descriptionMessageId: PresentationId;
  iconAssetId: AssetId;
  activePresentationId: PresentationId;
  resultPresentationId: PresentationId;
  durationMs: BalanceSymbol;
  eligibility: { minConditions: Partial<Record<ConditionKey, BalanceSymbol>> };
  outcome: {
    abilityDeltas: Partial<Record<AbilityKey, BalanceSymbol>>;
    conditionDeltas: Partial<Record<ConditionKey, BalanceSymbol>>;
  };
}
```

The catalog contains exactly these data-driven records. Components may display
by ID but must not switch on an ID to calculate rules:

| ID | Category | Required symbolic ability intent | Required symbolic condition intent |
|---|---|---|---|
| `bullpen-pitching` | `pitching` | `BULLPEN_VELOCITY_GAIN`, `BULLPEN_CONTROL_GAIN`, `BULLPEN_MOVEMENT_GAIN`, `BULLPEN_PITCHING_STAMINA_GAIN` | `BULLPEN_HEALTH_COST`, `BULLPEN_MOOD_DELTA`, `BULLPEN_ENERGY_COST` |
| `tee-batting` | `batting` | `TEE_CONTACT_GAIN`, `TEE_POWER_GAIN`, `TEE_THROWING_DELTA` | `TEE_HEALTH_COST`, `TEE_MOOD_DELTA`, `TEE_ENERGY_COST` |
| `fungo-drill` | `fielding` | `FUNGO_PITCHER_FIELDING_GAIN`, `FUNGO_FIELDING_GAIN`, `FUNGO_THROWING_GAIN`, `FUNGO_SPEED_GAIN` | `FUNGO_HEALTH_COST`, `FUNGO_MOOD_DELTA`, `FUNGO_ENERGY_COST` |
| `conditioning` | `conditioning` | `CONDITIONING_PITCHING_STAMINA_GAIN`, `CONDITIONING_SPEED_GAIN` | `CONDITIONING_HEALTH_DELTA`, `CONDITIONING_MOOD_DELTA`, `CONDITIONING_ENERGY_DELTA` |

Care definitions are likewise symbolic: immediate `care-eat` uses
`EAT_HEALTH_DELTA`, `EAT_MOOD_DELTA`, and `EAT_ENERGY_DELTA`; timed `care-play`
uses `PLAY_DURATION`, `PLAY_MIN_HEALTH`, `PLAY_MIN_ENERGY`, and its three
condition deltas; timed `care-rest` uses `REST_DURATION` and its three
condition deltas. No balance symbol in this document is a shipped numeric value.

## 6. Revision, wire adapter, response, retry, and lost-response semantics

The frontend submits one complete proposed state and a stable transition
identity. Rust is responsible for CAS, durability, ledger retention, and
authoritative response values.

### 6.1 Accepted versions and compatibility behavior

Frontend acknowledges `docs/contracts/save/schema-v1.json` as save schema `1`
and `docs/contracts/ipc/commands-v1.json` as IPC contract `1`. Every request
includes `contractVersion: 1`. The adapter validates that discriminator before
reading the rest of a response. An unknown IPC version is an incompatible
native-contract startup failure, not a best-effort parse. A loaded save with a
schema above `1` is handled only through wire status `incompatibleNewer`; its
bytes remain untouched and gameplay mutation stays disabled.

The domain's strict RFC 3339 input rule and the wire's stricter normalized form
are compatible: domain/user inputs with an explicit offset are parsed and
normalized before IPC, while v1 wire timestamps are emitted and accepted only
as `YYYY-MM-DDTHH:mm:ssZ` or `YYYY-MM-DDTHH:mm:ss.sssZ`.

### 6.2 Request and snapshot adapter mapping

| Semantic value | Canonical v1 wire value | Adapter rule |
|---|---|---|
| Proposed `transitionId` | `transitionId` | Copy exactly; every retry reuses it. |
| `transitionKind` | `kind` | Exhaustive one-to-one mapping of the six v1 tags. |
| `expectedRevision` | `expectedRevision` | Copy the last authoritative revision; never increment locally. |
| Semantic optional activity precondition | Required `precondition` object | Always emit `petId`, `activeActivityId`, and `receiptActivityId`; use explicit `null`, never omission. Derive values from the authoritative current state and operation. |
| Proposed `GameState` | `proposedGame` | Serialize the complete proposed game state after semantic and D-08 validation. |
| No semantic field | `contractVersion: 1`, `command: "commit_transition"` | Adapter-owned discriminators. |
| Semantic snapshot | Wire save envelope | Project `game`, `revision`, `schemaVersion`, and retry-floor state into the store while retaining wire-only `writtenAt` and ledger proof metadata in the adapter. |
| Semantic ledger `transitionKind` | Wire ledger `kind` | Rename on projection only. Gameplay never authors ledger records. |
| Optional semantic `subjectActivityId` | Required nullable wire `subjectActivityId` | `undefined` projects to `null`; a present ID copies exactly. |
| No semantic equivalent | Wire `requestDigest` and `committed` | Validate/preserve as native retry evidence; never calculate either in gameplay code. |

`createPet`, `updateAppearance`, `startActivity`, `resolveActivity`,
`acknowledgeCompletion`, and `applyImmediateCare` map one-to-one to wire `kind`.
For the structural precondition, the adapter supplies the current pet ID when a
pet is required, the expected active activity ID for relevant start/resolve
checks, and the subject receipt activity ID for acknowledgement; unused fields
are `null`. Rust's canonical transition-specific checks remain authoritative at
the persistence boundary.

### 6.3 Success mapping, including retained retries

```ts
type AcceptedCommit = {
  status: "accepted";
  source: "committed" | "alreadyCommitted";
  snapshot: SaveSnapshot;
  originalResult: {
    revision: Revision;
    writtenAt: UtcInstant;
    game: GameState;
    outcome: AppliedOutcome | null;
  };
};
```

The two success tags intentionally differ on the wire:

| Wire response | Store authority | Original transition result |
|---|---|---|
| `committed { snapshot, outcome }` | Replace client state with `snapshot`. | Build `originalResult` from `snapshot.revision`, `snapshot.writtenAt`, `snapshot.game`, and required-nullable `outcome`. |
| `alreadyCommitted { snapshot, committed }` | Replace client state with the latest `snapshot`. | Read the original revision, write time, game, and required-nullable outcome from `committed`. |

This explicitly accepts the intentional difference from the earlier semantic
proposal, where `alreadyCommitted` was sketched with an optional top-level
`outcome`. In canonical v1 it has **no** top-level outcome: the adapter maps
`alreadyCommitted.committed.outcome` to semantic `originalResult.outcome`.
It must not replace the store with `committed.game`, because that historical
game may precede later authoritative commits. Both wire outcomes are required
and nullable; `null` means that transition kind has no applied outcome.

For resolve, result presentation is driven by the matching receipt in latest
`snapshot.game` and checked against `originalResult.outcome`. For other kinds,
the nullable outcome is normally `null`. A mismatch between a resolve receipt
and the retained original outcome is an invalid native-contract state and
enters safe recovery rather than displaying or applying a second result.

### 6.4 Exact load, commit, and reset status mapping

| Canonical v1 status | Frontend application mapping |
|---|---|
| `load_save.missing` | Editable first-session state; keep the in-memory draft until its first commit succeeds. |
| `load_save.ready` | Adopt `snapshot`; inspect pending receipts before normal room interaction. |
| `load_save.recovered` | Adopt `snapshot`; show nonblocking recovery notice from `messageId`/`source`. |
| `load_save.corrupt` | Typed recovery route using `recoveryId` and `messageId`; block gameplay writes. |
| `load_save.incompatibleNewer` | Typed read-only/incompatible route; show `foundSchemaVersion`; never reset automatically. |
| `load_save.ioError` | Show typed load failure; offer retry only when `retryable`; do not invent empty committed state. |
| `load_save.writerOwnershipUnavailable` | `readOnly` disables mutations; `fatal` blocks startup. Display `messageId`. |
| `commit_transition.committed` | Accepted success per §6.3. |
| `commit_transition.alreadyCommitted` | Accepted retained retry per §6.3; latest `snapshot` wins. |
| `commit_transition.retryHorizonExceeded` | No mutation. Run operation-specific structural proof against `snapshot`; otherwise explicit uncertain recovery. Never auto-replay Eat/Costume. |
| `commit_transition.revisionConflict` | Adopt `snapshot`, discard the stale proposal, and re-evaluate intent through pure rules. |
| `commit_transition.preconditionFailed` | Adopt `snapshot`; map the exact `reason` as listed below. No automatic stale mutation replay. |
| `commit_transition.capacityError` | No mutation. Map `saveBytes`, `completionReceipts`, or `commitLedger` to a typed storage-capacity recovery state using `messageId`. |
| `commit_transition.invalidPayload` | No mutation. Treat as contract/programming failure, show safe `messageId`, and preserve current authoritative state. |
| `commit_transition.ioError` | Preserve current state. If retryable, retry only the byte-equivalent logical request with the same transition ID; otherwise enter write-failure recovery. |
| `commit_transition.writerOwnershipUnavailable` | Disable mutations or stop according to `mode`; never fall back to an additional writer. |
| `reset_save.reset` | Clear the gameplay projection only after success and restart the first-session flow. |
| `reset_save.ioError` | Preserve all current/draft UI state; display typed error and respect `retryable`. |
| `reset_save.writerOwnershipUnavailable` | Keep reset unavailable; apply `readOnly`/`fatal` mode. |

Canonical precondition reasons map exhaustively:

| Wire `reason` | Frontend meaning |
|---|---|
| `pet-missing` | Domain `pet-missing`. |
| `pet-already-exists` | Stale create intent; adopt snapshot and enter existing-pet flow. |
| `activity-active` | Domain `activity-active`, using authoritative active activity when present. |
| `activity-missing` | Domain `activity-missing`; re-inspect snapshot. |
| `activity-id-mismatch` | Domain `activity-id-mismatch`; discard stale proposal. |
| `activity-not-complete` | Domain `activity-not-complete`; recompute remaining time from snapshot and injected UTC. |
| `activity-already-resolved` | Domain `activity-already-resolved`; inspect/present its receipt if present. |
| `completion-receipt-pending` | Domain `completion-receipt-pending`; block Train, Eat, Play, Rest, and Costume until acknowledgement commits. |
| `receipt-missing` | Acknowledgement target is absent; re-inspect latest receipts and do not synthesize success. |
| `receipt-already-acknowledged` | Re-inspect the snapshot; if its postcondition proves acknowledgement, treat presentation as complete without mutating. |
| `transition-shape-mismatch` | Contract/programming failure; enter safe write-blocked recovery. |
| `save-read-only` | Domain `save-read-only`; disable all gameplay mutation. |

The frontend never branches on free-form text. `messageId` is presentation-only;
logic branches exclusively on `command`, `tag`, enumerated `reason`, `resource`,
`mode`, and `retryable`.

### 6.5 Retry and lost-response rules

- A lost native response is retried with the exact original `transitionId`,
  expected revision, proposal, and structural precondition. It is not rebuilt
  from a later snapshot.
- Within the retained 64-entry ledger horizon, an identical retry gets
  `alreadyCommitted` plus the original authoritative snapshot/outcome. This is
  a bounded guarantee, not an indefinite one.
- `revisionConflict` causes a reload and pure re-evaluation from the returned
  authoritative snapshot; it does not retry the stale proposal under a new ID.
- When the ID has fallen out of the ledger and its original expected revision
  predates `ledgerFloorRevision`, Rust returns `retryHorizonExceeded` with a
  snapshot and performs no mutation. The frontend never blindly replays it.
- For expired **resolve**, prove completion from the receipt matching
  `activityId`; for expired **acknowledge**, prove it from that receipt's
  `acknowledgedAt`; for expired **start**, prove it from the matching active
  activity. A proven postcondition is treated as committed.
- For expired immediate Eat and Costume transitions, there is no universally
  safe structural postcondition. Show an explicit uncertain-recovery state and
  require user-directed recovery; never automatically replay their mutation.
- Relaunch after a committed resolve but before acknowledgement presents the
  same pending receipt. It never reapplies the outcome. Acknowledge retries
  remain blocked/present-again until committed/alreadyCommitted or a safe
  horizon check proves acknowledgement.

## 7. Serializable deterministic fixture vectors

These JSON vectors are a semantic handoff, not canonical machine fixtures.
They use symbolic balance references so D-01 remains uncommitted. Rust must
translate them into shared valid/invalid `docs/contracts/**` fixtures without
introducing numeric balance values. All IDs and times intentionally satisfy
D-08. Every vector runs with an injected clock and fixed IDs.

### 7.1 Vector format

```json
{
  "vectorVersion": "0.1.1-stage-1",
  "balanceMode": "symbolic",
  "symbol": "$D_01_SYMBOL",
  "clock": "2030-01-01T00:00:00.000Z"
}
```

A symbolic value is a JSON string beginning with `$`; fixture runners resolve
it only from an explicitly labelled test-only balance table. Production does
not parse or persist symbolic values.

### 7.2 Four drill start/resolve vectors

```json
[
  {
    "id": "drill-bullpen-ready",
    "operation": "start-then-resolve",
    "input": {
      "definitionId": "bullpen-pitching",
      "definitionVersion": 1,
      "activityId": "activity-bullpen-001",
      "startTransitionId": "transition-start-bullpen-001",
      "resolveTransitionId": "transition-resolve-bullpen-001",
      "startedAt": "2030-01-01T00:00:00.000Z",
      "resolveAt": "2030-01-01T00:00:00.000Z",
      "durationMs": "$BULLPEN_DURATION",
      "requested": {
        "abilityDeltas": { "velocity": "$BULLPEN_VELOCITY_GAIN", "control": "$BULLPEN_CONTROL_GAIN", "movement": "$BULLPEN_MOVEMENT_GAIN", "pitchingStamina": "$BULLPEN_PITCHING_STAMINA_GAIN" },
        "conditionDeltas": { "health": "$BULLPEN_HEALTH_COST", "mood": "$BULLPEN_MOOD_DELTA", "energy": "$BULLPEN_ENERGY_COST" },
        "presentationId": "result.bullpen-pitching.v1"
      }
    },
    "expect": { "completionBoundary": "now-equals-completesAt-resolves", "receiptDefinitionId": "bullpen-pitching", "receiptPending": true, "applyExactlyOnce": true }
  },
  {
    "id": "drill-tee-ready",
    "operation": "start-then-resolve",
    "input": {
      "definitionId": "tee-batting",
      "definitionVersion": 1,
      "activityId": "activity-tee-001",
      "startTransitionId": "transition-start-tee-001",
      "resolveTransitionId": "transition-resolve-tee-001",
      "startedAt": "2030-01-01T00:00:00.000Z",
      "resolveAt": "2030-01-01T00:00:00.000Z",
      "durationMs": "$TEE_DURATION",
      "requested": {
        "abilityDeltas": { "contact": "$TEE_CONTACT_GAIN", "power": "$TEE_POWER_GAIN", "throwing": "$TEE_THROWING_DELTA" },
        "conditionDeltas": { "health": "$TEE_HEALTH_COST", "mood": "$TEE_MOOD_DELTA", "energy": "$TEE_ENERGY_COST" },
        "presentationId": "result.tee-batting.v1"
      }
    },
    "expect": { "completionBoundary": "now-equals-completesAt-resolves", "receiptDefinitionId": "tee-batting", "receiptPending": true, "applyExactlyOnce": true }
  },
  {
    "id": "drill-fungo-ready",
    "operation": "start-then-resolve",
    "input": {
      "definitionId": "fungo-drill",
      "definitionVersion": 1,
      "activityId": "activity-fungo-001",
      "startTransitionId": "transition-start-fungo-001",
      "resolveTransitionId": "transition-resolve-fungo-001",
      "startedAt": "2030-01-01T00:00:00.000Z",
      "resolveAt": "2030-01-01T00:00:00.000Z",
      "durationMs": "$FUNGO_DURATION",
      "requested": {
        "abilityDeltas": { "pitcherFielding": "$FUNGO_PITCHER_FIELDING_GAIN", "fielding": "$FUNGO_FIELDING_GAIN", "throwing": "$FUNGO_THROWING_GAIN", "speed": "$FUNGO_SPEED_GAIN" },
        "conditionDeltas": { "health": "$FUNGO_HEALTH_COST", "mood": "$FUNGO_MOOD_DELTA", "energy": "$FUNGO_ENERGY_COST" },
        "presentationId": "result.fungo-drill.v1"
      }
    },
    "expect": { "completionBoundary": "now-equals-completesAt-resolves", "receiptDefinitionId": "fungo-drill", "receiptPending": true, "applyExactlyOnce": true }
  },
  {
    "id": "drill-conditioning-ready",
    "operation": "start-then-resolve",
    "input": {
      "definitionId": "conditioning",
      "definitionVersion": 1,
      "activityId": "activity-conditioning-001",
      "startTransitionId": "transition-start-conditioning-001",
      "resolveTransitionId": "transition-resolve-conditioning-001",
      "startedAt": "2030-01-01T00:00:00.000Z",
      "resolveAt": "2030-01-01T00:00:00.000Z",
      "durationMs": "$CONDITIONING_DURATION",
      "requested": {
        "abilityDeltas": { "pitchingStamina": "$CONDITIONING_PITCHING_STAMINA_GAIN", "speed": "$CONDITIONING_SPEED_GAIN" },
        "conditionDeltas": { "health": "$CONDITIONING_HEALTH_DELTA", "mood": "$CONDITIONING_MOOD_DELTA", "energy": "$CONDITIONING_ENERGY_DELTA" },
        "presentationId": "result.conditioning.v1"
      }
    },
    "expect": { "completionBoundary": "now-equals-completesAt-resolves", "receiptDefinitionId": "conditioning", "receiptPending": true, "applyExactlyOnce": true }
  }
]
```

Each `resolveAt` is semantically `startedAt + durationMs`; the literal clock is
an equality-boundary label because duration remains symbolic. The canonical
fixtures will materialize it with an approved fixture-only balance table.

### 7.3 Care and receipt-policy vectors

```json
[
  {
    "id": "care-eat-immediate",
    "operation": "apply-immediate-care",
    "input": {
      "definitionId": "care-eat",
      "transitionId": "transition-eat-001",
      "at": "2030-01-02T00:00:00.000Z",
      "requested": {
        "conditionDeltas": { "health": "$EAT_HEALTH_DELTA", "mood": "$EAT_MOOD_DELTA", "energy": "$EAT_ENERGY_DELTA" },
        "abilityDeltas": {},
        "presentationId": "care.eat.v1"
      }
    },
    "expect": { "activityCreated": false, "receiptCreated": false, "durableImmediateEffect": true, "retryUsesSameTransitionId": true }
  },
  {
    "id": "care-play-ready",
    "operation": "start-then-resolve",
    "input": {
      "definitionId": "care-play",
      "activityId": "activity-play-001",
      "startTransitionId": "transition-start-play-001",
      "resolveTransitionId": "transition-resolve-play-001",
      "startedAt": "2030-01-03T00:00:00.000Z",
      "durationMs": "$PLAY_DURATION",
      "requested": { "abilityDeltas": {}, "conditionDeltas": { "health": "$PLAY_HEALTH_DELTA", "mood": "$PLAY_MOOD_DELTA", "energy": "$PLAY_ENERGY_DELTA" }, "presentationId": "result.care-play.v1" }
    },
    "expect": { "kind": "play", "receiptDefinitionId": "care-play", "receiptPending": true }
  },
  {
    "id": "care-rest-ready",
    "operation": "start-then-resolve",
    "input": {
      "definitionId": "care-rest",
      "activityId": "activity-rest-001",
      "startTransitionId": "transition-start-rest-001",
      "resolveTransitionId": "transition-resolve-rest-001",
      "startedAt": "2030-01-04T00:00:00.000Z",
      "durationMs": "$REST_DURATION",
      "requested": { "abilityDeltas": {}, "conditionDeltas": { "health": "$REST_HEALTH_DELTA", "mood": "$REST_MOOD_DELTA", "energy": "$REST_ENERGY_DELTA" }, "presentationId": "result.care-rest.v1" }
    },
    "expect": { "kind": "rest", "receiptDefinitionId": "care-rest", "receiptPending": true }
  },
  {
    "id": "pending-receipt-blocks-all-mutations",
    "operation": "action-availability",
    "input": { "pendingReceiptActivityId": "activity-bullpen-001" },
    "expect": {
      "blocked": ["train", "eat", "play", "rest", "costume"],
      "reason": "completion-receipt-pending",
      "allowed": ["inspect-status", "present-receipt", "acknowledge-receipt", "navigate", "recovery"]
    }
  },
  {
    "id": "costume-during-active-without-receipt",
    "operation": "update-appearance",
    "input": { "activeActivityId": "activity-fungo-001", "pendingReceiptActivityId": null, "transitionId": "transition-costume-001" },
    "expect": { "allowed": true, "changes": ["appearance"], "preserves": ["activeActivity", "conditions", "abilities"] }
  }
]
```

### 7.4 Receipt, cap, retry, and recovery vectors

```json
[
  {
    "id": "capped-outcome-truthfulness",
    "operation": "resolve",
    "input": { "activityId": "activity-tee-cap-001", "definitionId": "tee-batting", "requested": { "abilityDeltas": { "contact": "$TEE_CONTACT_GAIN" }, "conditionDeltas": {}, "presentationId": "result.tee-batting.v1" }, "fixtureInitialValue": "$ABILITY_MAX" },
    "expect": { "appliedAbilityDeltas": { "contact": 0 }, "cappedKeys": ["contact"], "receiptContains": ["activityId", "definitionId", "resolvedAt", "outcome", "acknowledgedAt"] }
  },
  {
    "id": "lost-resolve-response-within-horizon",
    "operation": "retry-commit",
    "input": { "transitionId": "transition-resolve-tee-001", "expectedRevision": 7, "ledgerRetainsTransition": true },
    "expect": { "response": "alreadyCommitted", "sameAuthoritativeSnapshot": true, "noSecondOutcomeApplication": true }
  },
  {
    "id": "lost-response-after-64-entry-horizon",
    "operation": "retry-commit",
    "input": { "transitionId": "transition-eat-001", "expectedRevision": 7, "ledgerFloorRevision": 8, "ledgerRetainsTransition": false },
    "expect": { "response": "retryHorizonExceeded", "mutationPerformed": false, "immediateMutationAutoReplay": false, "ui": "uncertain-recovery" }
  },
  {
    "id": "receipt-retention-and-recovery-order",
    "operation": "retain-and-present",
    "input": { "receiptCapacity": 20, "existingAcknowledgedReceipts": 20, "newReceipt": "activity-conditioning-001", "recoveryPending": ["activity-z-001", "activity-a-001"] },
    "expect": { "evict": "oldest-acknowledged-by-resolvedAt-then-activityId", "neverEvict": "unacknowledged", "present": "oldest-resolvedAt-then-activityId", "blockUntilAcknowledged": true }
  }
]
```

The capped vector intentionally uses an explicit **fixture-only** numeric `0` to
show the requested/effective shape at the maximum boundary; it does not choose
any product stat bound. The canonical fixture must provide the approved
fixture-only table that makes this relationship valid.

## 8. Required Rust and QA follow-up

Rust must either accept this contract as the semantic input to P1.6 or list
incompatible fields before publishing canonical schemas/IPC/fixtures. In
particular, the canonical contract must represent D-08 boundaries, the exact
`completion-receipt-pending` reason for every blocked mutation, the receipt
shape, revision/CAS, 20/64 capacity handling, pinned ledger entries, and the
`retryHorizonExceeded` no-replay response.

QA must independently exercise all vectors with fixed clocks and IDs, including
`now <`, `now ===`, and `now > completesAt`; retained and expired lost responses;
the all-mutation pending-receipt block; receipt oldest-first recovery; and the
requested/effective/capped receipt relationship.
