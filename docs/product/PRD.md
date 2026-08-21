# Kbogochi Pets — First Prototype Product Requirements

## Document control

- **Version:** 1.0-draft
- **Date:** 2026-08-21
- **Phase:** `team-prd`
- **Product authority:** User / Product Owner
- **Requirements owner:** Head Manager
- **Implementation owners:** Frontend & Gameplay Engineer and Tauri/Rust Platform Engineer
- **Independent verifier:** QA & Release Verifier
- **Source:** `.omc/specs/deep-interview-kbogochi-pets.md`
- **Companion contract:** `docs/product/game-system-spec.md`

This document makes the first playable prototype testable without silently resolving the open balance, care-depth, visual-detail, analytics-provider, or release-policy decisions. Any value or behavior labelled **pending approval** is a gate, not an approved product promise.

The Product Owner has approved two baselines for this phase: the gameplay surface is **320 × 288 logical pixels**, and care is **hybrid**—Eat is immediate, Play and Rest are timed, and Costume is an untimed persisted appearance change. Numeric effects, thresholds, durations, presentation depth, supported scale/window matrix, and visual production details remain separately gated below.

## 1. Product statement

Kbogochi Pets is a local-first Windows and macOS desktop pet for baseball fans. A player creates and names one pixel-art baseball-player pet, builds attachment through modular customization, cares for it in a room, and develops it as both a pitcher and position player through real-time select-and-observe activities that continue while the app is closed.

The first prototype must prove three things:

1. A new player can create a recognizable personal pet and reach its room within ten minutes.
2. The room makes care, status, customization, and four baseball drills understandable without outside instruction.
3. A timed activity survives application closure and resolves safely, visibly, and exactly once.

## 2. Users, need, and value

### Primary user

A baseball fan who enjoys player development, virtual pets, customization, and short check-in sessions. No baseball-stat expertise is assumed.

### User need

Fans may imagine personally coaching and caring for a developing player but cannot do so in real life. The product turns that fantasy into a persistent, low-pressure relationship with a player-pet.

### Value proposition

Create a player who feels personally yours, choose how to train and care for them, leave the app, and return to visible progress without an account or required internet connection.

## 3. Product principles

- Personal attachment precedes optimization.
- Training is asynchronous observation, never a dexterity mini-game.
- Every pet can develop both ability tracks; there is no permanent role lock.
- Offline gameplay is complete gameplay.
- Save integrity and duplicate-reward prevention outrank convenience.
- New drills and cosmetics are catalog-and-asset additions, not new simulation engines.
- Analytics is absent before explicit consent and never controls gameplay.

## 4. Prototype scope

### In scope

- One local pet and one local save.
- First-launch naming and modular appearance selection: body preset/type, color, hair, face, eyes, lips, and costume parts.
- A fixed 320 × 288 logical room and setup experience with nearest-neighbor whole-number scaling.
- Room actions: Train, Eat, Play, Rest, and Costume.
- Shared conditions: health, mood, and energy.
- Pitching abilities: velocity, control, movement, pitcher fielding, and pitching stamina.
- Position-player abilities: contact, power, fielding, throwing, and speed.
- Four data-driven drills: Bullpen Pitching, Tee Batting, Fungo Drill, and Conditioning.
- UTC elapsed-time activities that resolve on startup/resume.
- Versioned local JSON persistence, recovery states, and exactly-once committed results.
- Analytics consent controls and a local-only boundary; transmission is included only after D-05 approval.
- Internal/installable Windows and macOS prototype artifacts, with actual-platform evidence required for release-candidate claims.

### Non-goals

- Accounts, remote backend, cloud save, synchronization, or required connectivity.
- Multiple pets, multiplayer, trading, social accounts, leaderboards, or competitive modes.
- Skill-based baseball mini-games or the post-release drill catalog.
- Mobile or Linux releases, stores, updater infrastructure, or monetization.
- Tamper-proof clocks or anti-cheat.
- Inventory, currency, crafting, feeding stock, equipment economy, injury simulation, seasons, matches, or player retirement.
- General filesystem, shell, process, or unrestricted network access from the webview.
- Production analytics transport before provider, endpoint, retention, privacy copy, and event payload approval.

## 5. User stories

| ID | User story | Priority | Evidence |
|---|---|---:|---|
| US-01 | As a first-time player, I can name one pet so that it feels like mine. | Must | Setup component test and first-session smoke |
| US-02 | As a first-time player, I can preview and combine every required appearance category before confirming. | Must | Layer/option matrix and visual smoke |
| US-03 | As a player, I can confirm the pet and reach a recognizable room within ten minutes. | Must | Timed moderated/manual workflow |
| US-04 | As a player, I can identify Train, Eat, Play, Rest, Costume, health, mood, energy, and ability details from the room. | Must | Discoverability checklist and keyboard/click smoke |
| US-05 | As a player, I can inspect all five pitching and five position-player abilities without choosing a permanent role. | Must | UI/component test and state fixture |
| US-06 | As a player, I can choose one of four clearly described drills and see whether it is available. | Must | Catalog test and training workflow |
| US-07 | As a player, I can begin one timed activity and see its remaining time and disabled conflicting actions. | Must | Domain boundary tests and UI smoke |
| US-08 | As a player, I can close the application and return without pausing the activity. | Must | Fixed-clock integration and packaged relaunch smoke |
| US-09 | As a player, I receive a persisted result after completion, and retries or relaunches never apply it twice. | Must | Crash-point, boundary, and idempotency tests |
| US-10 | As a player, I can Eat when idle and use Costume or inspect status even while a timed activity is active. | Must | Action-availability matrix |
| US-11 | As a player, I receive an honest recovery screen rather than losing data when a save is corrupt, interrupted, or newer than the app understands. | Must | Native recovery fixtures and UI tests |
| US-12 | As a privacy-conscious player, I can deny analytics and still use every gameplay feature offline. | Must | No-network/traffic and full-flow smoke |
| US-13 | As a consenting player, I can later opt out and delete/reset the anonymous analytics identity and queued events. | Must for analytics boundary | Storage inspection and consent-state tests |

## 6. Primary user flows

### F-01: First launch to room

1. The app bootstraps and receives `missing` from local persistence.
2. The app opens Setup; no analytics event or identifier is created.
3. The player enters a valid name and selects one option in every required appearance category.
4. Each selection updates a layered preview; Back/Edit retains the uncommitted draft during the session.
5. Confirm shows the final name and appearance and requires an explicit Create action.
6. The app validates the draft, commits the first save, then enters `/room` from the committed response.
7. If persistence fails, the app keeps the draft in memory, explains that creation was not saved, and offers Retry. It must not enter the room as though the save succeeded.

### F-02: Normal return

1. The app loads the save through the bootstrap boundary.
2. If the save is valid and no activity is ready, the player enters the room with the last committed state.
3. If an activity is still pending, its current state is derived from persisted UTC times and an injected current instant.
4. If an activity is ready, F-05 resolves it before the UI presents a committed result.

### F-03: Inspect and care

1. From the room, the player can open status/ability detail or browse Costume after bootstrap; confirming a Costume change is subject to D-10's pending-receipt mutation gate.
2. Eat is an immediate committed care transition while idle and with no unacknowledged receipt.
3. Play and Rest are timed activities under the same one-active-activity rules as training.
4. The UI shows a reason when an action is unavailable; disabled controls are not the only explanation.
5. Effects follow `game-system-spec.md`; the hybrid care topology is approved, while all numeric values, thresholds, durations, and presentation depth remain pending D-01/D-02 approval.

### F-04: Start a drill

1. Train opens the catalog containing exactly the four prototype definitions.
2. A drill detail shows its category, duration, affected abilities/conditions, availability, and select-and-observe nature.
3. Start is disabled when another timed activity exists, a completion receipt is unacknowledged, or eligibility fails.
4. On confirmation, TypeScript calculates a versioned planned outcome and UTC `startedAt`/`completesAt` using an injected clock.
5. The transition is committed before the room/catalog shows the activity as active.
6. A revision conflict reloads the latest save and re-evaluates availability; it never starts a second activity silently.

### F-05: Resolve and acknowledge an activity

1. On bootstrap/resume, `now < completesAt` leaves the activity pending; `now >= completesAt` makes it resolvable.
2. TypeScript applies the stored planned outcome, clears the matching active activity, and creates an unacknowledged completion receipt.
3. Rust durably compare-and-commits that entire proposed transition.
4. Only a committed or already-committed response may update the UI and open the result summary.
5. If the app closes after commit but before acknowledgement, the same receipt is shown again on return; the reward is not reapplied.
6. Dismissing the result commits `acknowledgedAt`. After that commit, later launches do not show it again.
7. Until acknowledgement commits, every save-mutating Train, Eat, Play, Rest, or Costume action returns `completion-receipt-pending`.

### F-06: Save recovery

1. `missing` starts Setup.
2. `recovered` loads the verified highest-revision valid candidate and shows a non-blocking recovery notice.
3. `corrupt` preserves/quarantines the original and offers Retry plus an explicit destructive-reset path with confirmation.
4. `incompatibleNewer` preserves the save unchanged, blocks writes, and explains that a newer app version is required.
5. `fatalIo` blocks mutation, retains in-memory state where safe, and offers Retry/Exit without claiming a save succeeded.

### F-07: Analytics consent

1. Default state is `unknown`, functionally equivalent to no consent.
2. Before explicit opt-in, the app creates no anonymous ID and queues/transmits no event.
3. Deny persists the decision and dismisses the prompt; all gameplay remains available offline.
4. Consent may create a random anonymous ID and enable the approved event allowlist, but local queue/network implementation remains gated by D-05.
5. Opt-out immediately stops collection/transmission and deletes the queue and anonymous ID. Re-consent creates an unrelated ID.

## 7. Functional requirements

### Setup and appearance

- **FR-SET-01:** First launch with no save routes to Setup; a valid existing pet routes to Room.
- **FR-SET-02:** Name validation is deterministic and visible before commit. Approved D-08 is the sole authority: normalize to Unicode NFC, trim outer whitespace, require 1–20 grapheme clusters and at most 80 UTF-8 bytes, allow Unicode letters/numbers plus non-leading/non-trailing/non-repeated internal ASCII space, hyphen, or apostrophe, and reject controls, line breaks, bidi controls, and invisible format characters.
- **FR-SET-03:** Setup must require stable IDs for body preset/type, color, hair, face, eyes, lips, and costume parts.
- **FR-SET-04:** The preview uses the designer's deterministic layer order and deliberate fallback for missing assets.
- **FR-SET-05:** Creation is not complete until the native save commit succeeds.
- **FR-SET-06:** Setup supports click, keyboard focus/activation, error, retry, and loading states. Hover is supplemental.

### Room, care, and abilities

- **FR-ROOM-01:** The room exposes Train, Eat, Play, Rest, and Costume at top level.
- **FR-ROOM-02:** Health, mood, and energy are always visible; both full ability tracks are reachable in at most one additional interaction.
- **FR-ROOM-03:** Costume and status remain available during a timed activity.
- **FR-CARE-01:** At most one of Training, Play, or Rest may be active.
- **FR-CARE-02:** Eat is immediate and is unavailable during any timed activity.
- **FR-CARE-03:** Play and Rest use the same persisted UTC activity model and completion receipt behavior as Training.
- **FR-CARE-04:** An unavailable action exposes a stable typed reason such as `activity-active`, `condition-too-low`, or `save-read-only`.
- **FR-CARE-05:** No condition or ability can exceed approved bounds; clamping occurs once in the TypeScript transition and is represented in result details.
- **FR-CARE-06:** A successful Eat commits its immediate condition outcome before the UI presents changed values; it creates no timed activity or completion receipt.
- **FR-CARE-07:** Costume commits stable appearance IDs without changing any condition or ability and remains available while a timed activity is active.
- **FR-CARE-08:** While any completion receipt is unacknowledged, Train, Eat, Play, Rest, and Costume mutation are all unavailable with typed reason `completion-receipt-pending`. Status inspection, result acknowledgement, recovery, and navigation remain available.

### Training

- **FR-TRN-01:** The catalog contains the stable IDs `bullpen-pitching`, `tee-batting`, `fungo-drill`, and `conditioning`.
- **FR-TRN-02:** Definitions are typed/versioned data, not drill-specific component branches.
- **FR-TRN-03:** Every definition includes duration, eligibility, signed ability/condition deltas, presentation IDs, and definition version.
- **FR-TRN-04:** Starting persists a stable activity ID, definition ID/version, UTC start/completion instants, and planned outcome.
- **FR-TRN-05:** Closing the app performs no background work; elapsed time is resolved from persisted UTC instants on return.
- **FR-TRN-06:** Completion applies all gains/costs and the receipt in one durable transition exactly once.
- **FR-TRN-07:** Catalog edits cannot change an already-active planned outcome.

### Persistence and recovery

- **FR-SAV-01:** Rust owns app-data paths, versioned JSON load/migration, validation, serialized writes, revision assignment, atomic replacement, backup/recovery, and typed errors.
- **FR-SAV-02:** TypeScript owns all gameplay rules and proposes complete transitions; Rust validates trust-boundary shape and structural preconditions without recomputing rewards.
- **FR-SAV-03:** Commits use expected revision, stable transition ID, transition kind, and relevant structural precondition.
- **FR-SAV-04:** A repeated transition ID returns the committed snapshot or no-op, never a duplicate mutation.
- **FR-SAV-05:** Corrupt, interrupted, incompatible-newer, and I/O states are distinct. No path silently erases or resets user data.
- **FR-SAV-06:** Production logs exclude pet name, full save content, local paths, analytics identifiers, and user-entered content.
- **FR-SAV-07:** The completion receipt shape in `game-system-spec.md` is authoritative: it includes `definitionId`, requested deltas, effective deltas, and capped keys. Any older architecture example with a raw outcome is non-normative until reconciled.
- **FR-SAV-08:** A failed first-save commit retains the complete setup draft in memory and exposes Retry; no room transition or committed-state update occurs.
- **FR-SAV-09:** A stale revision causes reload and deterministic re-evaluation of the intended action; it never causes a blind overwrite.
- **FR-SAV-10:** A lost commit response is retried with the original transition ID. `alreadyCommitted` with the historical committed snapshot is guaranteed only while that transition remains in D-10's 64-entry ledger. After eviction, native returns `retryHorizonExceeded` with the latest authoritative snapshot and performs no mutation; the application reloads and applies operation-specific recovery without automatically replaying an uncertain immediate Eat or Costume mutation.
- **FR-SAV-11:** Under approved D-09, a reviewed single-instance mechanism admits exactly one writer; failure to establish ownership produces a typed read-only/fatal startup state. One in-process queue serializes accepted operations, while CAS and stable transition IDs remain mandatory. G1 freezes this mechanism and its two-process test contract; implemented/runtime proof belongs to G2 and actual-platform repetition to G7.

### Analytics and privacy

- **FR-AN-01:** Before consent there is no identifier, queue write, event transmission, analytics SDK call, or network requirement.
- **FR-AN-02:** Allowed candidate event names are `app_launch`, `active_day`, `customization_completed`, `training_started`, and `training_completed`; payload schemas remain disabled until D-05 approval.
- **FR-AN-03:** Forbidden fields include pet name/ID, appearance IDs, abilities, conditions, save content, free text, local paths, direct identity, and unapproved device fingerprints.
- **FR-AN-04:** Gameplay commits precede analytics candidates. Analytics failure cannot fail, retry, or roll back gameplay.
- **FR-AN-05:** Consent choice persists separately from the gameplay save. Opt-out deletes the local queue and anonymous ID.
- **FR-AN-06:** Until D-05 is fully approved, ship a no-op sink and consent UI/state only, with no network capability or transmission.

## 8. Error and recovery behavior

| Condition | Required player-facing behavior | Forbidden behavior |
|---|---|---|
| Validation error | Keep draft/state, identify the field/action, permit correction | Discard draft; write partial save |
| Save revision conflict | Reload committed state, re-evaluate the intended action, explain if it is no longer valid | Blind overwrite; silently duplicate activity |
| Retry after lost response | Reuse the same transition ID. Within the retained 64-entry ledger accept `alreadyCommitted`; after eviction accept `retryHorizonExceeded`, reload its authoritative snapshot, and perform no automatic mutation replay | Promise indefinite retry history; generate a fresh transition ID for the uncertain mutation |
| Completion receipt pending | Present the oldest receipt first and permit acknowledgement, status, recovery, and navigation only | Mutate through Train, Eat, Play, Rest, or Costume before acknowledgement commits |
| Temporary/interrupted write | Recover only a fully valid highest-revision candidate and disclose recovery | Prefer an invalid newer file; auto-reset |
| Corrupt save | Preserve/quarantine bytes, block unsafe mutation, offer Retry and confirmed reset | Delete/replace on load |
| Newer schema | Preserve untouched, block mutation, explain upgrade requirement | Downgrade or rewrite |
| Native I/O failure | Show retryable/fatal state without sensitive path details | Claim success or update committed UI optimistically |
| Malformed timestamp | Reject/quarantine as typed invalid data; do not resolve | Guess local timezone or award a result |
| Backward clock | Keep activity pending and show non-negative remaining time | Apply negative duration/cost or crash |
| Missing asset | Show deliberate fallback and diagnostic-safe message | Break setup or render invisible control |
| Offline analytics | Continue gameplay; retain only consented bounded events if D-05 permits a queue | Block or roll back gameplay |

## 9. Quality and platform requirements

- **NFR-01:** Domain time tests use injected clocks and never sleep.
- **NFR-02:** `now == completesAt` resolves; all `<`, `==`, and `>` boundaries have automated evidence.
- **NFR-03:** The logical gameplay surface is 320 × 288 and uses approved whole-number CSS scaling and letterboxing; no critical control may clip at supported sizes.
- **NFR-04:** Controls use semantic labels, visible keyboard focus, and activation without hover. Reduced motion preserves timing semantics.
- **NFR-05:** The webview receives no arbitrary filesystem, shell, process, opener, clipboard, or unrestricted HTTP permission.
- **NFR-06:** Frontend and Rust validate shared current-schema fixtures; contract changes are versioned.
- **NFR-07:** Windows claims require Windows evidence and macOS claims require macOS evidence for the exact artifact/build ID.
- **NFR-08:** First-session completion is assessed with a clean-profile workflow and a ten-minute target, not inferred from unit tests.
- **NFR-09:** Canonical end-to-end tests live under `tests/e2e/**`; the design asset manifest lives at `docs/design/asset-manifest.json`; versioned save, IPC, and shared fixture contracts live under `docs/contracts/**`. Consumers must not create competing `e2e/**`, `src/assets/manifest.json`, or root `contracts/**` sources of truth.

## 10. Product success and measurement

The first prototype succeeds when independent QA demonstrates the acceptance criteria below. The longer-term stated adoption goal is 100 daily active users, but analytics can measure only consented users; any DAU report must be labelled **consented/measured DAU**, never total DAU.

If D-05 is approved, supporting funnel measures are downloads, customization completion, first training start, training return/completion, and short-term retention. Measurement must not change the offline-first product behavior.

## 11. Acceptance criteria

| ID | Acceptance criterion | Minimum evidence |
|---|---|---|
| AC-01 | In QA's scripted clean-profile, unassisted workflow, the user completes every required appearance category and reaches the room within ten minutes; the room shows the confirmed name and the exact selected appearance IDs/layers. | Component tests plus timed manual smoke; all scripted checkpoints pass |
| AC-02 | On first room entry, Train, Eat, Play, Rest, and Costume are visible labelled controls; health, mood, and energy are visible; all ten abilities are reachable in one interaction. | UI tests plus discoverability checklist; every item passes |
| AC-03 | The four named drills exist as typed versioned catalog data and render without drill-specific simulation branches. | Catalog/domain test and code review |
| AC-04 | Only one timed activity is permitted; Eat is unavailable while one is active; Costume/status remain available. | Pure availability matrix plus UI test |
| AC-05 | Start persists stable IDs, definition version, planned outcome, and strict UTC start/completion instants before showing active state. | Contract fixture and integration test |
| AC-06 | Closing and reopening does not pause elapsed time; `<` remains pending and `==`/`>` resolves. | Fixed-clock tests and packaged relaunch smoke |
| AC-07 | A result's gains/costs and receipt commit once. Retry, duplicate resume, and post-commit/pre-ack relaunch never apply a second outcome. | Fault-point/idempotency matrix |
| AC-08 | A pending result may reappear before acknowledgement, but never after acknowledgement is durably committed. | Application/store and relaunch tests |
| AC-09 | Normal restart preserves name, appearance, conditions, abilities, activity, and receipt state. | Cross-language fixtures and actual-platform smoke |
| AC-10 | Interrupted, corrupt, incompatible-newer, and I/O save states preserve data and follow their distinct recovery UX. | Native fault tests and UI recovery smoke |
| AC-11 | Before consent, storage and traffic inspection find no analytics ID, queued event, or transmission; denied/offline users retain full gameplay. | Privacy test and offline full-flow smoke |
| AC-12 | Opt-out deletes the analytics ID and queue; re-consent creates an unrelated ID if analytics is approved. | State/adapter tests |
| AC-13 | Pixel output is crisp and critical controls remain readable, clickable, and keyboard focusable at every approved window scale. | Designer matrix plus actual-build screenshots/checks |
| AC-14 | Installable Windows and macOS artifacts pass install, launch, setup, save/reload, activity-return, and exactly-once smoke checks on their actual platforms. | QA reports tied to artifact checksum/build ID |
| AC-15 | Eat while idle durably applies exactly the approved immediate condition outcome, creates no activity/receipt, and the committed values survive restart. | Pure transition, native commit, UI, and restart tests |
| AC-16 | Play and Rest each persist a timed activity; at completion they apply their approved outcome once and create an authoritative unacknowledged receipt. | Fixed-clock domain, contract fixture, and relaunch tests |
| AC-17 | A Costume change made while idle or during a timed activity durably preserves the chosen appearance after restart and changes no condition or ability value. | Before/after state assertion plus restart smoke |
| AC-18 | A first-save I/O failure leaves the complete setup draft editable, does not enter Room, and a successful Retry commits that same draft. | Fault-injected component/application test |
| AC-19 | A stale revision reloads the latest committed snapshot and re-evaluates the requested action; an invalidated action is explained and no field is blindly overwritten. | Two-revision integration fixture |
| AC-20 | After a lost response, retry uses the same transition ID. A retained ledger record returns the one `alreadyCommitted` snapshot; an evicted record returns `retryHorizonExceeded` with authoritative reload state and no mutation. Uncertain immediate Eat/Costume is never automatically replayed. | Fault-injected retained-entry, 64-entry eviction, and application recovery tests |
| AC-21 | Approved D-08 name/string/list/file/ledger/receipt bounds pass exactly at min/max and reject one-over/invalid values consistently in TypeScript and Rust, including NFC/grapheme/UTF-8 name cases. | Shared valid/invalid fixtures under `docs/contracts/**` |
| AC-22 | G1 contains the approved D-09 single-instance mechanism and executable two-process test contract. At G2 the harness proves one writer/no corruption; at G7 QA repeats launch behavior on actual Windows and macOS. An in-process-only test satisfies none of these runtime gates. | Contract review at G1; native harness at G2; actual-platform evidence at G7 |
| AC-23 | Under approved D-10, any unacknowledged receipt blocks Train, Eat, Play, Rest, and Costume mutation with `completion-receipt-pending`; oldest-first presentation and one-at-a-time acknowledgement apply; no unacknowledged receipt or its pinned ledger record is evicted; 20-receipt/64-ledger retention and `retryHorizonExceeded` behavior are enforced. | Shared capped-result fixture, all-action blocking UI/domain tests, retention/eviction tests, and recovery multi-receipt test |

## 12. Decision status and gates

| ID | Status and decision | Required handling | Gate impact |
|---|---|---|---|
| D-01 | Condition/ability numeric bounds and initial values, drill durations, gains/costs, eligibility thresholds, and progression curve; excludes all name/schema limits | Symbolic balance constants and deterministic test fixtures only | Final Stage 5 behavior/balance |
| D-02 | Numeric/signed effects, eligibility thresholds, durations, and presentation depth for the approved hybrid Eat/Play/Rest/Costume topology | Keep values symbolic and presentation minimal | Final Stage 4 care balance/presentation |
| D-03 | Palette, source-pixel grid within the approved 320 × 288 canvas, sprite sizes, animations, and asset pipeline | Versioned placeholders | Visual integration approval |
| D-04 | Window min/max, approved whole-number scales, and fallback/letterbox behavior around the approved 320 × 288 canvas | Preserve 320 × 288; whole-number scale only | Resize/platform visual gate |
| D-05 | Analytics provider, endpoint, retention, privacy text, approved payloads, queue/retry/deletion policy | Consent state plus no-op sink; no network capability | Any analytics transport |
| D-06 | Product casing, bundle ID, version, icons, architectures, signing/notarization | Explicitly unsigned development identity | Release-candidate identity/public distribution |
| D-07 | Supported OS versions, native runners, credentials, target date, and team capacity | Report tested environments only | Cross-platform RC claim and schedule |
| D-08 | **Approved reversible technical default:** name normalization/content and all schema limits in `.omc/decisions/D-08-contract-bounds.md` | D-08 is the sole authority for name and schema bounds; encode exact values in shared contracts/fixtures | Required at G1 contract freeze and G2 persistence scaffold |
| D-09 | **Approved reversible technical default:** Tauri-compatible single-instance writer, in-process serialization, CAS, and fatal/read-only ownership failure | Freeze mechanism/test contract at G1; prove harness at G2; repeat on actual platforms at G7 | G1 design contract, G2 runtime, G7 platform evidence |
| D-10 | **Approved reversible technical default:** all mutations blocked while result pending; oldest-first acknowledgement; 20 receipts; 64 ledger entries with pinned records and bounded retry guarantee | Use `completion-receipt-pending`; after ledger eviction return `retryHorizonExceeded` with reload/no mutation | G1 receipt/IPC contract, G4/G5 behavior, G8 evidence |

No implementation owner may convert D-01/D-02 symbolic values into shipped balance without an approval record. D-08/D-09/D-10 are approved, conservative, reversible technical defaults and must be implemented exactly unless revised through their decision records. Stage 2 remains blocked because the canonical Stage 1 contracts, fixtures, design/QA artifacts, and independent G1 recheck are not yet complete—not because D-08/D-09/D-10 are undecided.
