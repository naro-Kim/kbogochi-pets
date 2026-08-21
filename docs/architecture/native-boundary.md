# Kbogochi Pets — Tauri 2 Native Boundary

## Contract status

- **Stage:** P1.6 contract publication; no Rust/application scaffold exists.
- **Contract version:** save schema `1`; IPC contract `1`.
- **Native owner:** Tauri/Rust Platform Engineer.
- **Gameplay owner:** Frontend & Gameplay Engineer. TypeScript remains authoritative for eligibility, durations, deltas, clamping, and transition construction.
- **Independent verifier:** QA & Release Verifier.
- **Governing decisions:** D-08 contract bounds, D-09 single writer, D-10 receipt/ledger retention. These approved records override older PRD or game-spec text that still calls them open or blocks only timed actions.

Canonical machine contracts and fixtures live only under `docs/contracts/**`. Runtime types may be generated or adapted from them, but generated copies are not new sources of truth.

## Boundary in one sentence

The webview proposes a complete, already-calculated current-schema `GameState`; Rust validates untrusted shape and structural preconditions, serializes access, assigns the next revision, records the idempotency result, and durably replaces the local file without calculating gameplay.

Rust owns:

- Tauri application-data path resolution;
- single-instance writer ownership and in-process operation serialization;
- load, current-schema validation, sequential migration orchestration, CAS, atomic replacement, backup, quarantine, and recovery;
- stable-transition retry retention and typed expired-horizon behavior;
- narrow lifecycle notification, native window constraints, capabilities, packaging, and platform evidence.

Rust does not own:

- drill/care duration, eligibility, gain, cost, clamp, or balancing rules;
- deciding a proposed `AppliedOutcome` from the pet's values;
- UI routes, result presentation, animation, local-time formatting, or asset composition;
- background reward execution while the app is closed;
- analytics transport before D-05 approval.

## Command surface

The initial surface is exactly:

| Command | Purpose | Mutation |
|---|---|---:|
| `load_save` | Establish writer state, recover/migrate/validate the local save, and return a typed bootstrap result. | Only a disclosed recovery/migration replacement after writer ownership is established. |
| `commit_transition` | Compare and durably commit one complete TypeScript-proposed transition. | Yes. |
| `reset_save` | Perform an explicit user-confirmed destructive reset while preserving/quarantining the prior bytes when possible. | Yes. |

Requests never contain filesystem paths, URLs, process names, shell commands, or unrestricted byte payloads. `commit_transition` carries a stable `transitionId`, `expectedRevision`, tagged `kind`, structural precondition, and proposed `GameState`. The frontend retries a lost response with the byte-equivalent logical request and the same transition ID; it never assigns a fresh ID to the same attempt.

`commit_transition` checks in this order while holding the application operation mutex:

1. Writer ownership and current save availability.
2. Request byte/depth/shape bounds and current schema.
3. A retained ledger record for the same transition ID. An exact retained retry returns `alreadyCommitted`; a different payload for the same ID returns `invalidPayload` without mutation.
4. The D-10 expired retry horizon: if the ID is absent and `expectedRevision < ledgerFloorRevision`, return `retryHorizonExceeded` with the authoritative snapshot and no mutation.
5. Revision CAS.
6. D-10 pending-receipt gate. Except for `acknowledgeCompletion`, every gameplay mutation (`createPet`, `updateAppearance`, `startActivity`, `resolveActivity`, and `applyImmediateCare`) is rejected with exact reason `completion-receipt-pending` while any receipt is unacknowledged. In product terms this blocks Train, Eat, Play, Rest, and Costume. Reset is a separate explicit recovery operation, not a gameplay bypass.
7. Operation-specific structural preconditions and current/proposed topology.
8. D-08 bounds and schema validation on the proposed state.
9. Receipt and ledger pruning/capacity rules.
10. Rust-assigned revision, UTC `writtenAt`, retained response record, and durable replacement.

The response is authoritative. UI/store state must not advance before `committed` or `alreadyCommitted`.

## Structural checks by transition kind

Rust verifies structure, never formulas:

- `createPet`: current pet is absent; proposed pet is present; no receipt or activity is invented.
- `updateAppearance`: pet identity, conditions, abilities, active activity, and receipts are unchanged; only appearance differs.
- `startActivity`: current activity is absent; proposed activity is present with the requested precondition ID; pet values and receipts are unchanged; UTC order and stored planned-outcome shape are valid.
- `resolveActivity`: current matching activity is present and complete according to the caller-supplied proposal flow; proposed state removes it, adds exactly one matching unacknowledged receipt, and does not alter unrelated identity/appearance. Cross-language fixtures, not Rust formula code, prove applied deltas correspond to TypeScript rules.
- `acknowledgeCompletion`: the matching receipt exists and changes only from `acknowledgedAt: null` to a valid UTC instant; other gameplay state is unchanged.
- `applyImmediateCare`: current activity is absent; proposed state changes permitted pet conditions only and creates no activity or receipt. Rust does not decide the numeric effect.

The native implementation may use diff helpers to enforce these invariants, but it must not embed catalog IDs as reward switches or reproduce clamp logic.

## Save envelope and D-08 validation

`docs/contracts/save/schema-v1.json` defines the current on-disk envelope. Validation is two-layered:

1. JSON Schema rejects unknown properties, missing fields, unsafe ID alphabets, wrong scalar/container types, map keys outside the 10 ability/3 condition sets, duplicate capped keys, and array maxima.
2. Required runtime checks enforce properties JSON Schema cannot portably express: 1 MiB before deserialization/allocation, nesting depth 16, Unicode NFC plus trim, 1–20 grapheme clusters, 80 UTF-8 bytes, forbidden controls/bidi/format characters, semantic timestamp order, pet/activity/receipt topology, known manifest IDs, balance bounds, revision/floor ordering, pinning, and mutation-specific diffs.

Persisted UTC instants are strict RFC 3339 normalized to `Z`. The UI alone formats local time. A malformed or out-of-order instant is never guessed or resolved.

The save contains zero or one pet, zero or one active activity, at most 20 receipts, and at most 64 ledger records. The file itself is capped at 1 MiB, so size may become the earlier capacity limit.

## D-10 receipt and retry retention

A completion receipt always preserves `activityId`, `definitionId`, `resolvedAt`, nullable `acknowledgedAt`, and `AppliedOutcome.requested`, effective ability/condition deltas, and unique `cappedKeys`. The shared capped fixture demonstrates requested and effective values differing.

Before a new receipt is appended, Rust evicts only acknowledged receipts, oldest `resolvedAt` then lexical `activityId`, until the result contains at most 20. It never evicts an unacknowledged receipt. An over-capacity loaded state or multiple pending receipts outside an explicitly typed recovery path is never silently truncated.

Before a ledger record is appended, Rust evicts oldest unpinned records until the result contains at most 64. Records supporting the current active activity or an unacknowledged receipt are pinned. If no safe candidate exists, return `capacityError` and leave revision/state unchanged. Each retained entry stores the committed gameplay result and outcome required to reproduce the original transition result; the normal response also includes the latest authoritative snapshot so clients never roll back after a delayed retry.

Eviction advances `ledgerFloorRevision`. `alreadyCommitted` is guaranteed only for a retained identical transition. If an absent ID's expected revision is older than the floor, `retryHorizonExceeded` returns the latest snapshot and performs no mutation. The frontend may use structural proof for expired Start, Resolve, or Acknowledge. Expired Eat and Costume are never auto-replayed; uncertain cases enter explicit recovery.

Receipt acknowledgement is its own durable transition. Bootstrap/resume presents pending receipts by oldest `resolvedAt`, then `activityId`. Closing before acknowledgement re-presents the same receipt without reapplying its outcome. Every mutation remains blocked until all recovery-visible pending receipts are acknowledged one at a time.

## Persistence and recovery

The implementation resolves fixed sibling paths internally in the application-data directory: primary, temporary, backup, and quarantine names are constants, not request data. All `load_save`, `commit_transition`, and `reset_save` operations share one process-owned async mutex/queue.

Write sequence:

1. Serialize and enforce depth/1 MiB limits before touching the primary.
2. Create/truncate a sibling temporary file through the controlled path.
3. Write all bytes and flush file contents.
4. Apply the platform-tested backup/replacement sequence.
5. Synchronize the parent directory where supported and meaningful.
6. Return success only after the durable boundary succeeds.

Load examines primary, temporary, and backup candidates without mutating until writer ownership exists. It validates candidates fully and chooses only the highest valid revision according to the documented recovery order. Outcomes are distinct:

- `missing`: no candidate exists;
- `ready`: primary current-schema save is valid;
- `recovered`: a valid non-primary candidate or deterministic migration was durably promoted;
- `corrupt`: bytes are preserved/quarantined and unsafe mutation is blocked;
- `incompatibleNewer`: newer-schema bytes remain untouched and writes are blocked;
- `ioError`: retryable/fatal typed failure with no sensitive path;
- `writerOwnershipUnavailable`: D-09 ownership could not be established, so mutation is disabled or startup stops.

V1 has no older schema migration. Future migrations are sequential, deterministic, fixture-backed, preserve the original until the new current version is durable, and never silently downgrade a newer save.

## D-09 single-writer mechanism

Use the official Tauri 2 single-instance plugin (`tauri-plugin-single-instance`) as the reviewed prototype mechanism, initialized before other plugins that could read or mutate gameplay state. Its second-instance callback may activate/unminimize/focus the existing main window; it must ignore forwarded command-line arguments and working-directory data and must not forward save content.

Only the process that successfully establishes the application identity and single-instance ownership may load a mutable snapshot. A second launch exits after the focus signal. Failure or ambiguity while establishing ownership returns the typed `writerOwnershipUnavailable` read-only/fatal startup state; it never falls back to two writers.

Single-instance ownership is defense one, not the only defense. The accepted process also uses the single operation mutex, revision CAS, stable transition IDs, atomic replacement, and recovery. Cross-process file locking is reserved for a reviewed D-09 revision if runtime evidence finds the plugin unreliable for the chosen identity/app-data configuration.

### G2 runtime proof contract

The Rust scaffold must provide a reproducible harness that launches two native processes concurrently against the same temporary application identity/app-data directory and records process IDs, ownership result, focus/exit result, command attempts, revisions, and final save bytes. The test passes only when:

- exactly one process becomes writer;
- the losing process never loads a mutable competing snapshot and performs no commit/reset/recovery write;
- concurrent attempted mutations produce no lost revision, duplicate activity/outcome, interleaving, or corruption;
- repeated runs cover the race, not just an already-running steady state;
- in-process mutex-only evidence is rejected.

Stage 1 specifies this harness; it does not claim the G2 runtime evidence exists.

### G7 actual-platform proof contract

QA repeats the same two-process launch/race probes against the exact checksummed packaged artifacts on actual supported Windows and macOS environments. Each record includes OS version, architecture, bundle identity, toolchain, artifact checksum, and observed focus/exit/write behavior. A source build, browser test, cross-compiled artifact, or result from the other OS cannot satisfy this proof. Stage 1 and G2 do not imply G7 passes.

## Capabilities and lifecycle

The main window capability allowlists only the three custom commands and core window operations needed for minimize/unminimize/focus/resize. No general filesystem, shell, process, HTTP, opener, clipboard, or remote asset permission is granted. CSP defaults to packaged application assets and Tauri IPC; remote scripts, images, and connections are absent. A capability/plugin expansion requires a reviewed threat-boundary note.

Rust emits a payload-free resume/focus notification. The frontend responds with `load_save`, an injected UTC clock, and the same pure inspect/resolve flow used at bootstrap. Rust runs no timer, daemon, or reward engine while closed.

The native content minimum is 320 × 288 logical pixels. The frontend renders an exact 320 × 288 child at integer scale 1, 2, or 3 and letterboxes remaining space. Rust prevents a smaller content area but does not grant extra native privilege for rendering. Windows display scaling and macOS Retina/non-Retina behavior require actual-build evidence.

## Logging and privacy

Production logs may include contract version, error code, transition kind, revision, and redacted correlation ID. They exclude pet name, save JSON, user input, local paths, appearance IDs, analytics identifiers, and credentials. Analytics remains a frontend no-op/local consent boundary with no native network capability until D-05 is approved.

## Stage 1 handoff and evidence

Frontend receives:

- `schema-v1.json` and `commands-v1.json`;
- exact wire tags/error reasons and shared fixtures;
- the rule that latest `snapshot` is authoritative while retained `committed` data identifies the original transition result;
- explicit `retryHorizonExceeded` no-mutation handling;
- all-mutation `completion-receipt-pending` behavior.

QA receives fixtures for capped outcomes, boundaries, stale revision, pending mutation block, retained/expired retry horizon, corrupt data, and newer schema classification. Runtime assertions remain `NOT RUN` until implementation exists. G1 contract review must not be reported as G2 or G7 execution evidence.

## Escalation triggers

Escalate to the Head Manager before implementation if the frontend cannot map these tagged responses, any gameplay formula appears necessary in Rust, original retry-result retention cannot fit the 1 MiB envelope, a plugin broadens capabilities, single-instance ownership is unreliable, a platform requires destructive recovery behavior, or D-06/D-07 identity/platform inputs block packaging.
