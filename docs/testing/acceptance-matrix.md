# First Prototype Acceptance Matrix

## Document control

- **Matrix version:** 0.1-stage-1
- **Date:** 2026-08-21
- **Owner:** QA & Release Verifier
- **Scope:** Test design and evidence slots for the first prototype
- **Sources:** `docs/product/PRD.md`, `docs/product/game-system-spec.md`, `docs/architecture/technical-architecture.md`, D-02/D-03/D-04/D-08/D-09/D-10, `.omc/plans/first-prototype-plan.md`, and `.omc/reviews/team-prd-critique.md`
- **Current execution state:** Historical Stage 1 planning baseline. Rows were not retroactively rewritten after implementation; later source results are recorded in `prototype-retest-2.md`. No packaged release candidate has been approved.
- **Gate statement:** This document completes the P1.1 matrix-authoring output only. It does not approve G1.

> **Appearance evidence update:** Refined composable idle layers and the modular Setup/review/Room/Costume renderer are now accepted at source/browser level in [`appearance-ui-source-browser-verification.md`](appearance-ui-source-browser-verification.md). Multi-frame animation cycles and separated room plates remain missing. This historical matrix is not retroactively rewritten: packaged Windows/macOS, screen-reader, and real image-decode-failure claims remain unverified unless a later exact-build report records them.

## Authority and conflict notes

The approved decision records govern where older documents are stale:

1. D-08, D-09, and D-10 are approved reversible technical defaults, even where the PRD or game-system document still calls them open.
2. D-10 blocks **all save-mutating actions** while any completion receipt is unacknowledged: Train, Eat, Play, Rest, and Costume changes. Status inspection and recovery/navigation remain available. `completion-receipt-pending` is the expected typed rejection until a canonical contract records another approved identifier.
3. D-09 at G1 requires a named single-instance mechanism, failure/read-only behavior, and an executable two-process test contract. Runtime proof belongs at G2; actual packaged Windows and macOS proof belongs at G7.
4. `alreadyCommitted` is guaranteed only while the transition record is retained. An absent transition older than `ledgerFloorRevision` must take the typed `retryHorizonExceeded` no-mutation path; an immediate Eat or Costume mutation is never automatically replayed after that horizon.
5. D-08, not D-01, owns pet-name and persistence-contract bounds. D-01/D-02 continue to own numeric game balance and care effects.

## Status fields

`Build / fixture` identifies one immutable build, artifact checksum, commit, or contract fixture version. `Evidence / retest` holds the execution path/link and, after a fix, the prior result plus retest build. Initial `—` values are deliberate Stage 1 slots.

## G1 contract-verification ledger

These statuses cover document/schema/fixture evidence only. They do not change any G2 runtime, G5 behavior, G7 platform, or G8 release row below.

| G1 check | Reviewed identity | Status | Evidence / retest |
|---|---|---|---|
| JSON syntax, reference resolution, and deterministic static fixture classification | Save schema `1`; IPC contract `1`; corpus `d08-d10-v1` | PASS | `.omc/reviews/qa-contract-verification.md` — canonical 19/19 parse; 43 unique `$ref` targets; generated 40/40 file-manifest match; 36/36 applicable schema classifications |
| Frontend/native canonical version and adapter mapping | Frontend semantic `0.1.1-stage-1`; save `1`; IPC `1` | PASS | `.omc/reviews/frontend-contract-acceptance.md`; `.omc/reviews/qa-contract-verification.md` |
| Authoritative capped receipt and pending-receipt pinned-ledger invariant | `capped-outcome.json`; `pending-receipt-block-response.json` | PASS | `.omc/reviews/qa-contract-verification.md` |
| D-09 single-writer G1 mechanism and two-process proof contract | `docs/architecture/native-boundary.md` P1.6 | PASS | `.omc/reviews/qa-contract-verification.md`; runtime G2/G7 rows remain `NOT RUN` |
| D-10 all-mutation gate, receipt order, retained/expired retry contract | Save/IPC v1 plus frontend/native contracts | PASS | `.omc/reviews/qa-contract-verification.md`; behavior/runtime rows remain `NOT RUN` |
| D-08 and D-10 canonical boundary fixture completeness | Deterministic corpus `d08-d10-v1`, 40 cases | PASS | `.omc/reviews/qa-contract-verification.md` — independent generation, repeat determinism, schema classification, byte/depth and retention assertions pass |
| Plan v1.2 and symbolic D-01 G1 ordering | Plan `1.2`; D-01 delivered proposal | PASS | `.omc/reviews/qa-contract-verification.md` — numeric Product Owner approval remains explicitly gated at G4/G5, not G1 |
| Overall independent G1 contract verdict | Save `1`; IPC `1`; semantic `0.1.1-stage-1`; corpus `d08-d10-v1` | PASS | `.omc/reviews/qa-contract-verification.md`; no G2/G5/G7/G8 status implied |

## PRD acceptance criteria

| ID | Observable evidence design | Required evidence classes | Evidence producer → independent verifier | Phase / gate | Build / fixture | Status | Evidence / retest |
|---|---|---|---|---|---|---|---|
| AC-01 | Clean profile: complete name plus every appearance category, confirm, commit, and reach Room in ≤10 minutes; committed room shows the exact selected IDs/layers. Include keyboard path and failed-save draft retention separately under AC-18. | `A-UI`, `A-E2E`, `M-DEV`; `P-WIN`, `P-MAC` at RC | Designer supplies checkpoints; Frontend implements; QA runs/times | G3; repeat G7/G8 | — | NOT RUN | — |
| AC-02 | First room entry shows labelled Train/Eat/Play/Rest/Costume, three conditions, and all ten abilities within one interaction; required-control checklist is 100%. | `A-UI`, `A-E2E`, `M-DEV`; `P-WIN`, `P-MAC` at RC | Designer defines expected states; Frontend implements; QA verifies | G3/G4; repeat G7/G8 | — | NOT RUN | — |
| AC-03 | Catalog contains exactly four unique stable IDs with versions and renders by iteration; structural review finds no drill-ID simulation branch. | `A-DOM`, `A-UI`, `R-CODE` | Frontend produces catalog/tests; QA reruns/reviews | G5 | — | NOT RUN | — |
| AC-04 | Exhaustive idle/active/read-only/pending-receipt availability matrix proves one timed slot. During active: Eat rejects, Costume/status remain available. During pending receipt: every mutation, including Costume, rejects. | `A-DOM`, `A-UI`, `A-E2E` | Frontend implements; QA verifies | G4/G5 | — | NOT RUN | — |
| AC-05 | Start proposal and committed envelope contain stable activity/transition/definition IDs, definition version, planned outcome, strict UTC `startedAt`/`completesAt`; UI shows active only from committed response. | `A-DOM`, `A-CON`, `A-APP`, `A-RUST` | Frontend owns semantics; Rust owns canonical contract/commit; QA verifies | G1 contract; G2/G5 runtime | — | NOT RUN | — |
| AC-06 | Injected-clock checks at `<`, `==`, and `>`; close process, advance fixed clock, reopen. No background work is assumed; equality resolves and a backward clock stays pending/non-negative. | `A-DOM`, `A-APP`, `A-E2E`, `P-WIN`, `P-MAC` | Frontend owns resolution; Rust supplies lifecycle/load; QA verifies | G5; G7/G8 | — | NOT RUN | — |
| AC-07 | Before-write, interrupted-write, after-commit/lost-response, duplicate-resume, close-before-ack, and immediate-relaunch fault points apply one outcome and one receipt only. | `A-DOM`, `A-APP`, `A-RUST`, `A-E2E`, `P-WIN`, `P-MAC` | Frontend + Rust in separate owned layers; QA verifies | G5; G7/G8 | — | NOT RUN | — |
| AC-08 | Pending receipt reappears after close/relaunch without value changes; lost acknowledgement response retries the same transition; committed/already-committed acknowledgement removes pending state and later relaunch does not show it. | `A-APP`, `A-UI`, `A-E2E`, `P-WIN`, `P-MAC` | Frontend owns presentation; Rust owns durable ack; QA verifies | G5; G7/G8 | — | NOT RUN | — |
| AC-09 | Round trip and normal restart preserve name, appearance, 3 conditions, 10 abilities, active activity, receipts, revision, and timestamps exactly. | `A-CON`, `A-RUST`, `A-E2E`, `P-WIN`, `P-MAC` | Rust owns persistence; Frontend owns adapter/UI; QA verifies | G3–G5; G7/G8 | — | NOT RUN | — |
| AC-10 | Distinct interrupted, corrupt, incompatible-newer, and I/O fixtures preserve originals and produce the specified typed UI. Recovery picks only the valid highest-revision candidate; no silent reset. | `A-CON`, `A-RUST`, `A-UI`, `A-E2E`, `P-WIN`, `P-MAC` | Rust owns recovery; Frontend owns UX; QA verifies | G3/G6; G7/G8 | — | NOT RUN | — |
| AC-11 | Before consent inspect storage, IPC/network traffic, capabilities, and SDK calls: no ID, queue, event, or transmission. Denied and offline profiles complete all gameplay. | `A-APP`, `A-E2E`, `R-CODE`, `P-WIN`, `P-MAC` | Frontend owns consent/no-op; Rust owns capability boundary; QA verifies | G6; G7/G8 | — | NOT RUN | — |
| AC-12 | If analytics is approved, opt-out deletes ID/queue immediately and re-consent creates an unrelated ID; if D-05 remains unapproved, verify no-op/no-network and mark re-consent transport branch `BLOCKED`, not passed. | `A-APP`, `A-RUST` if native state exists, `A-E2E` | Frontend + Rust only within approved D-05 scope; QA verifies | G6/G8 | — | NOT RUN | — |
| AC-13 | For every Designer-declared integer scale, verify 320×288 logical surface, nearest-neighbor crispness, deliberate letterbox, readable text, click targets, visible focus, keyboard activation, no clipped critical control, reduced motion, and 320×288 native minimum. | `A-UI`, `A-E2E`, `M-DEV`, `P-WIN`, `P-MAC` | Designer supplies matrix; Frontend/Rust implement; QA captures actual-build evidence | G6; G7/G8 | — | NOT RUN | — |
| AC-14 | Exact-checksum Windows and macOS artifacts each install, launch, complete setup, save/reload, start/return/resolve/ack once, exercise recovery, and record uninstall expectation. Source/cross-build evidence is invalid. | `P-WIN`, `P-MAC` | Rust builds; QA runs on each actual OS | G7/G8 | — | NOT RUN | — |
| AC-15 | Idle Eat commits approved/fixture-labelled effective condition deltas once, creates neither activity nor receipt, survives restart, and never updates UI before commit. Active/pending-receipt Eat rejects without mutation. | `A-DOM`, `A-APP`, `A-RUST`, `A-UI`, `A-E2E`, RC restart | Frontend owns rule; Rust owns commit; QA verifies | G4; G7/G8 smoke | — | NOT RUN | — |
| AC-16 | Play and Rest each store timed planned outcome/UTC data, honor `<`/`==`/`>`, apply approved/fixture-labelled effects once, and create an authoritative unacknowledged receipt with requested/effective/capped result. | `A-DOM`, `A-CON`, `A-APP`, `A-RUST`, `A-E2E`, RC relaunch | Frontend owns rules; Rust owns contract/commit; QA verifies | G4/G5; G7/G8 | — | NOT RUN | — |
| AC-17 | Costume commits during idle and active states, survives restart, preserves active activity byte-for-byte, and changes no condition/ability. It rejects during any unacknowledged receipt under D-10. | `A-DOM`, `A-APP`, `A-RUST`, `A-UI`, `A-E2E`, RC restart | Frontend owns semantic transition/UI; Rust owns commit; QA verifies | G4/G5; G7/G8 | — | NOT RUN | — |
| AC-18 | Fault the first save before durable commit: full name/appearance draft remains editable, route stays Setup, committed store is unchanged, and Retry commits the identical draft before Room entry. | `A-APP`, `A-UI`, `A-RUST`, `A-E2E` | Frontend owns draft/route; Rust supplies fault contract; QA verifies | G3/G8 | — | NOT RUN | — |
| AC-19 | Two-revision fixture: stale request returns conflict; app reloads authoritative snapshot, deterministically re-evaluates original intent, explains invalidation if applicable, and performs no blind overwrite/new activity. | `A-APP`, `A-RUST`, `A-E2E` | Rust owns CAS; Frontend owns reload/re-evaluation; QA verifies | G3/G5/G8 | — | NOT RUN | — |
| AC-20 | Test two paths: (a) retained ledger returns `alreadyCommitted`/one snapshot for the same transition ID; (b) evicted ID older than floor returns `retryHorizonExceeded`, never mutates, checks operation-specific durable postcondition, and never auto-replays Eat/Costume. | `A-APP`, `A-CON`, `A-RUST`, `A-E2E` | Rust owns ledger/error; Frontend owns safe recovery logic; QA verifies | G1 contract; G3/G5/G8 runtime | — | NOT RUN | — |
| AC-21 | Cross-language fixtures pass every D-08 exact boundary and one-over/invalid case listed in the D-08 section below, including 1 MiB pre-allocation and depth 16. TS and Rust accept/reject identically. | `A-CON`, `A-DOM`, `A-RUST` | Rust publishes canonical fixtures; Frontend consumes; QA compares | G1 fixtures; G2 enforcement | — | NOT RUN | — |
| AC-22 | G1 review names the Tauri-compatible single-instance mechanism and failure state. G2 harness and G7 packaged tests start two OS processes on one temporary app-data directory and prove exactly one writer, no lost revision, duplicate activity/effect, or corruption. | `A-CON`/mechanism review at G1, `A-RUST` at G2, `P-WIN`, `P-MAC` at G7 | Rust implements/measures; QA independently executes/reviews | G1 design; G2 runtime; G7/G8 actual OS | — | NOT RUN | — |
| AC-23 | Capped shared fixture preserves `definitionId`, requested/effective deltas, unique capped keys. Verify all-mutation pending gate, oldest-first recovery order, separate durable ack, receipt 20/21 eviction, ledger 64/pinning/capacity/floor, retained retry, and expired retry without mutation. | `A-CON`, `A-DOM`, `A-APP`, `A-RUST`, `A-UI`, `A-E2E`, RC relaunch | Frontend owns receipt policy/UI; Rust owns contract/retention; QA verifies | G1 contract; G5; G8 | — | NOT RUN | — |

## Game-system acceptance criteria

| ID | Observable evidence design | Required evidence classes | Evidence producer → independent verifier | Phase / gate | Build / fixture | Status | Evidence / retest |
|---|---|---|---|---|---|---|---|
| GS-AC-01 | Valid state requires every appearance base field, ≤16 known costume keys, all 3 conditions, both 5-stat tracks; omissions/unknown IDs reject. | `A-DOM`, `A-CON` | Frontend semantics + Rust contract → QA | G1/G3 | — | NOT RUN | — |
| GS-AC-02 | Exactly four unique versioned definitions each include duration, eligibility, signed outcome maps, and presentation IDs. | `A-DOM`, `R-CODE` | Frontend → QA | G5 | — | NOT RUN | — |
| GS-AC-03 | Exhaustive idle/active/read-only/pending-receipt availability matrix returns one stable typed reason for each rejection. | `A-DOM`, `A-UI` | Frontend → QA | G4/G5 | — | NOT RUN | — |
| GS-AC-04 | Train/Play/Rest share one active slot; Eat is immediate; Costume/status do not occupy or alter the slot; D-10 pending receipt blocks every mutation. | `A-DOM`, `A-APP`, `A-UI` | Frontend → QA | G4/G5 | — | NOT RUN | — |
| GS-AC-05 | Fixed UTC vectors prove `<` pending, `==`/`>` ready, explicit-offset normalization to `Z`, out-of-order rejection, backward-clock non-negative pending, and closure-independent computation. | `A-DOM`, `A-CON`, `A-E2E`, RC relaunch | Frontend + Rust contract → QA | G5/G7 | — | NOT RUN | — |
| GS-AC-06 | Fixture near upper/lower stat bounds clamps once and records differing requested/effective maps plus unique capped keys; no second clamp on retry. | `A-DOM`, `A-CON` | Frontend semantics + Rust shape → QA | G1/G5 | — | NOT RUN | — |
| GS-AC-07 | Resolve atomically applies deltas, clears activity, adds receipt once across same-ID retry, duplicate resume, process close, and write fault points. | `A-DOM`, `A-APP`, `A-RUST`, `A-E2E`, `P-WIN`, `P-MAC` | Frontend + Rust → QA | G5/G7/G8 | — | NOT RUN | — |
| GS-AC-08 | Before ack, same receipt can reappear without effects; ack is durable and after commit cannot reappear. All mutations remain blocked until ack response is committed/already-committed. | `A-APP`, `A-UI`, `A-RUST`, `A-E2E` | Frontend + Rust → QA | G5/G8 | — | NOT RUN | — |
| GS-AC-09 | Dependency/code review finds gameplay formulas only in pure TypeScript domain; Rust, React, Zustand, and analytics contain no competing duration/eligibility/delta/clamp rules. | `R-CODE`, fixture parity | Frontend/Rust supply paths → QA reviews | G1/G4/G5 | — | NOT RUN | — |
| GS-AC-10 | Every D-01/D-02 numeric value is either backed by an approval record or visibly fixture-labelled in source, UI/build notes, and evidence; no fixture value is presented as balance. | `R-CODE`, `A-DOM`, manual build-label check | Head Manager records approval; Frontend consumes → QA | G4/G5/G8 | — | NOT RUN | — |
| GS-AC-11 | Eat immediate/no receipt; Play and Rest timed/one receipt; each care effect matches approved D-01/D-02 or labelled fixture values and persists. | `A-DOM`, `A-CON`, `A-APP`, `A-RUST`, `A-E2E` | Frontend + Rust → QA | G4/G5 | — | NOT RUN | — |
| GS-AC-12 | Costume idle/active commits appearance only, survives restart, preserves activity, and is rejected while a result is pending. | `A-DOM`, `A-APP`, `A-RUST`, `A-E2E` | Frontend + Rust → QA | G4/G5 | — | NOT RUN | — |
| GS-AC-13 | Separate first-save, stale-revision, retained lost-response, and expired-horizon scenarios produce the safe results defined in the mandatory scenario section. | `A-APP`, `A-RUST`, `A-E2E` | Frontend + Rust → QA | G3/G5/G8 | — | NOT RUN | — |
| GS-AC-14 | Shared D-08 fixtures give identical TS/Rust decisions for every boundary, invalid Unicode/control input, oversized/deep document, collection cap, and unknown field. | `A-CON`, `A-DOM`, `A-RUST` | Rust publishes; Frontend consumes → QA | G1/G2 | — | NOT RUN | — |
| GS-AC-15 | D-09 contract review at G1 plus real concurrent-process proof at G2 and actual packaged Windows/macOS proof at G7; in-process mutex evidence alone is explicitly insufficient. | `A-RUST`, `P-WIN`, `P-MAC` | Rust → QA | G1/G2/G7/G8 | — | NOT RUN | — |
| GS-AC-16 | Full D-10 receipt and ledger boundary matrix passes: authoritative receipt, all-mutation gate, deterministic ordering, durable ack, safe 20/64 eviction, pinning, capacity, retained and expired retries. | `A-CON`, `A-DOM`, `A-APP`, `A-RUST`, `A-E2E` | Frontend + Rust → QA | G1/G5/G8 | — | NOT RUN | — |

## Mandatory cross-cutting scenarios

These rows expand high-risk acceptance criteria; passing only the summary row above is insufficient.

| Scenario | Exact expected observation | Evidence / owner | Gate | Build | Status | Evidence / retest |
|---|---|---|---|---|---|---|
| D-02 hybrid care topology | One shared availability table and transition suite proves Train/Play/Rest mutual exclusion, idle-only immediate Eat, always-inspectable status, active-state Costume availability, and the D-10 pending-result override. Numeric effects remain approved D-01/D-02 values or visibly fixture-labelled. | `A-DOM`, `A-UI`, `A-E2E`; Frontend → QA | G4/G5 | — | NOT RUN | — |
| D-03 colorful pixel room | The versioned Designer matrix and actual UI show one coherent colorful baseball room, readable pet focal point, deterministic modular layers, required action/status exposure, required visual states, and only manifest-backed assets with source/placeholder status. | Designer visual matrix + `A-UI`, `M-DEV`, `P-WIN`, `P-MAC`; Designer/Frontend → QA | G1 observability; G3/G6/G7 delivery | — | NOT RUN | — |
| D-10 pending mutation block | With ≥1 unacknowledged receipt, Train, Eat, Play, Rest, and Costume mutation each return `completion-receipt-pending` and leave revision/state unchanged. Status inspection and recovery/navigation still work. | `A-DOM`, `A-APP`, `A-UI`, `A-E2E`; Frontend → QA | G5 | — | NOT RUN | — |
| D-10 bootstrap/order | Pending receipt is shown before normal room interaction. Recovery-only multiple pending receipts sort by oldest `resolvedAt`, then `activityId`; acknowledge exactly one at a time and keep all mutations blocked until none remain. | `A-APP`, `A-UI`, `A-E2E`; Frontend → QA | G5 | — | NOT RUN | — |
| D-10 acknowledgement loss | Close or lose response after durable acknowledgement. Retry same transition ID; committed/already-committed snapshot unblocks. No response must optimistically clear pending state. | `A-APP`, `A-RUST`, `A-E2E`; Frontend + Rust → QA | G5 | — | NOT RUN | — |
| Receipt capacity 20/21 | At 20 receipts, append evicts oldest acknowledged by `resolvedAt`, then `activityId`; never evicts pending. Over-bound or multiple pending outside recovery is rejected/typed recovery, never silently truncated. | `A-CON`, `A-DOM`, `A-RUST`; Frontend + Rust → QA | G1/G5 | — | NOT RUN | — |
| Ledger capacity/pinning | At 64 entries, evict oldest unpinned. Active-start and pending-result resolution records remain pinned. If all are unsafe, typed capacity error occurs with no revision/state mutation. | `A-CON`, `A-RUST`; Rust → QA | G1/G5 | — | NOT RUN | — |
| Retained-ledger retry | Same transition ID still retained returns `alreadyCommitted` and the authoritative committed snapshot/outcome; values and revision do not increment again. | `A-APP`, `A-RUST`; Rust response + Frontend handling → QA | G3/G5 | — | NOT RUN | — |
| Expired retry horizon | ID absent and expected revision older than floor returns `retryHorizonExceeded` with authoritative snapshot and no mutation. Resolve/start/ack checks structural durable postcondition. Eat/Costume are never auto-replayed; uncertain cases enter explicit recovery. | `A-CON`, `A-APP`, `A-RUST`, `A-E2E`; Frontend + Rust → QA | G1/G3/G5 | — | NOT RUN | — |
| D-09 G1 contract | Canonical native boundary names reviewed Tauri-compatible single-instance mechanism, application-owned in-process serialization, CAS, second-launch focus/exit behavior, and typed read-only/fatal state if ownership cannot be established. Two-process harness inputs/assertions are specified. | Contract review; Rust publishes → QA reviews | G1 | — | NOT RUN | — |
| D-09 G2 runtime | Harness starts two native processes on one temporary app-data directory; exactly one writer, no mutable competing snapshot, lost revision, duplicate activity/effect, or corrupt/interleaved save. In-process-only test fails this row. | `A-RUST`; Rust provides harness, QA runs | G2 | — | NOT RUN | — |
| D-09 G7 Windows/macOS | Repeat second-launch and concurrent-write probes against exact packaged artifact independently on actual Windows and macOS. | `P-WIN`, `P-MAC`; QA | G7/G8 | — | NOT RUN | — |
| First-save failure | Fault before first durable save: complete draft stays editable, route/store do not claim creation, Retry uses same draft and stable transition where applicable, Room opens only from committed response. | `A-APP`, `A-UI`, `A-RUST`, `A-E2E`; Frontend + Rust → QA | G3 | — | NOT RUN | — |
| Stale revision | Competing committed revision causes typed conflict; latest snapshot reloads, original intent is re-evaluated, invalid action is explained, and no field is blindly overwritten. | `A-APP`, `A-RUST`, `A-E2E`; Frontend + Rust → QA | G3/G5 | — | NOT RUN | — |
| Lost response | Fault after durable commit and before response. Same transition ID retry follows retained or expired-horizon policy; never a fresh ID for the same mutation and never duplicate effects. | `A-APP`, `A-RUST`, `A-E2E`; Frontend + Rust → QA | G3/G5 | — | NOT RUN | — |
| Eat effect | Approved or fixture-labelled requested/effective condition deltas commit once while idle; no activity/receipt; reload matches committed state. Active and pending-receipt rejection paths do not mutate. | `A-DOM`, `A-RUST`, `A-E2E`; Frontend + Rust → QA | G4 | — | NOT RUN | — |
| Play/Rest effects | Each uses UTC timed lifecycle, planned outcome, clamp-once result, authoritative receipt, acknowledgement, and exactly-once restart behavior. | `A-DOM`, `A-CON`, `A-RUST`, `A-E2E`; Frontend + Rust → QA | G4/G5 | — | NOT RUN | — |
| Costume effect | Idle/active change persists appearance only and preserves active activity/stats; pending receipt rejects mutation until ack. | `A-DOM`, `A-RUST`, `A-E2E`; Frontend + Rust → QA | G4/G5 | — | NOT RUN | — |
| Scale 1 | 320×288 logical/native-min content, crisp nearest-neighbor output, no clipping, labelled controls, visible focus, keyboard/click targets, deliberate letterbox. | Designer matrix + `A-E2E`, `P-WIN`, `P-MAC`; QA | G6/G7 | — | NOT RUN | — |
| Scale 2 | 640×576 rendered content with the same semantic/focus/click/no-clip checks and no fractional sprite/canvas scaling. | Designer matrix + `A-E2E`, `P-WIN`, `P-MAC`; QA | G6/G7 | — | NOT RUN | — |
| OS display behavior | Representative Windows display scaling and macOS Retina plus available non-Retina behavior are captured from actual builds; unavoidable physical-pixel variance is recorded, never inferred. | `P-WIN`, `P-MAC`; QA | G7/G8 | — | NOT RUN | — |

## D-08 boundary checklist

Every item requires a valid minimum/maximum case and one invalid/over-bound case where meaningful, in the same canonical fixture version for both validators.

| Bound | Required fixture observations | Contract owner → verifier | Build / fixture | Status | Evidence / retest |
|---|---|---|---|---|---|
| Pet name normalization/size | NFC plus outer trim before validation; 1 and 20 grapheme clusters valid when ≤80 UTF-8 bytes; empty, 21 graphemes, and 81 bytes reject. Include composed/decomposed Korean or other Unicode parity. | Rust publishes; Frontend validator consumes → QA | — | NOT RUN | — |
| Pet name characters | Unicode letters/decimal numbers valid; one internal ASCII space, `-`, or `'` valid. Leading/trailing/repeated separators, control, line break, bidi control, and invisible format characters reject. | Rust + Frontend → QA | — | NOT RUN | — |
| Stable IDs | Length 1 and 64 matching `[a-z0-9][a-z0-9._-]{0,63}` pass; empty, 65, uppercase/unsafe characters, or unsafe first character reject; generated UUID is lowercase. | Rust + Frontend → QA | — | NOT RUN | — |
| Presentation/message IDs | Safe ASCII identifier alphabet through 128 characters passes; empty/129/unsafe character rejects. | Rust + Frontend → QA | — | NOT RUN | — |
| Save bytes | Exactly 1 MiB may reach deserialization subject to schema validity; 1 MiB + 1 byte rejects before deserialization/allocation. | Rust → QA | — | NOT RUN | — |
| Cardinality | Exactly 0/1 pet and 0/1 active activity pass; representations of more than one reject. | Rust + Frontend → QA | — | NOT RUN | — |
| Maps and capped keys | `costumeSlots` 16 known keys pass/17 rejects; ability outcome keys are only the 10 known abilities; condition keys only the 3 known conditions; `cappedKeys` ≤13 unique known keys, duplicate/unknown/14th reject. | Rust + Frontend → QA | — | NOT RUN | — |
| Receipt and ledger arrays | Completion receipts ≤20 and commit ledger ≤64 validate with D-10 semantic eviction/pinning tests; 21/65 raw current-schema states reject unless produced through the approved pruning transition. | Rust + Frontend → QA | — | NOT RUN | — |
| Analytics queue | If D-05 permits a queue, ≤100 consented allow-listed events pass and 101/pre-consent/forbidden payload rejects. If not approved, queue remains unavailable. | Frontend; Rust if native storage → QA | — | NOT RUN | — |
| Nesting/unknown fields | JSON depth 16 passes when otherwise valid; depth 17 rejects. Unknown current-schema properties reject unless explicitly forward-compatible. | Rust + Frontend → QA | — | NOT RUN | — |
| UTC instants/order | Strict RFC 3339 with explicit offset parses and normalizes to `Z`; malformed/missing offset rejects; `completesAt < startedAt` rejects. | Rust + Frontend → QA | — | NOT RUN | — |

## Actual-platform evidence ledger

Neither row may pass from browser automation, source review, another OS, or a cross-compiled artifact.

| Platform | Exact required record | Build ID / checksum | Tester / date | Status | Evidence / retest |
|---|---|---|---|---|---|
| Windows | OS version, architecture, toolchain, installer format, signing label, install/launch, scale 1/2 plus display scaling, setup/save/reload, timed close/reopen, exactly-once receipt/ack, recovery, two-process single-writer, uninstall expectation. | — | — | NOT RUN | — |
| macOS | OS version, architecture, toolchain, artifact format, signing/notarization/stapling label, install/launch, scale 1/2 plus Retina/non-Retina available behavior, setup/save/reload, timed close/reopen, exactly-once receipt/ack, recovery, two-process single-writer. | — | — | NOT RUN | — |

## Planned automated command evidence

| Command | Required from | Build / commit | Environment | Exit | Status | Output path/link |
|---|---|---|---|---|---|---|
| `pnpm lint` | G2 onward | — | — | — | NOT RUN | — |
| `pnpm typecheck` | G2 onward | — | — | — | NOT RUN | — |
| `pnpm test -- --run` | G2 onward | — | — | — | NOT RUN | — |
| `pnpm exec playwright test tests/e2e` | G3 onward | — | — | — | NOT RUN | — |
| `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check` | G2 onward | — | — | — | NOT RUN | — |
| `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` | G2 onward | — | — | — | NOT RUN | — |
| `cargo test --manifest-path src-tauri/Cargo.toml` | G2 onward | — | — | — | NOT RUN | — |
| `pnpm tauri build` | G7 on each target OS | — | — | — | NOT RUN | — |

## Stage 1 completeness and known gaps

### Coverage report

- PRD criteria mapped: **23/23**.
- Game-system criteria mapped: **16/16**.
- Requested critique cases explicitly expanded: D-10 all-mutation blocking; D-09 G1/G2/G7 split; retained ledger versus `retryHorizonExceeded`; every D-08 bound; first-save/stale/lost-response; Eat/Play/Rest/Costume effects; scale 1/2 and actual OS evidence.
- G1 document/schema/fixture checks: **PASS** as recorded above. Runtime, behavior, packaged-platform, and release execution results remain **0** and their rows stay `NOT RUN`.

### G1 closure and later evidence boundary

The independent rerun in `.omc/reviews/qa-contract-verification.md` passes the Plan v1.2 G1 contract gate. The prior critique items are closed at G1:

1. Canonical save/IPC v1 schemas, capped receipt, corrected pinned pending-receipt fixture, and deterministic 40-case boundary corpus are published and independently classified.
2. Frontend semantic `0.1.1-stage-1` accepts the Rust-custodied save/IPC v1 mapping.
3. Plan v1.2 records P1.1–P1.7b publication; the symbolic D-01 proposal exists and defers product balance approval explicitly to G4/G5.
4. D-09 mechanism/test design and D-10 all-mutation/retention/retry-horizon contracts are normative at G1.

G2 must still implement and compare the TypeScript/Rust validators and execute the two-process harness. G5 must prove transition/retention behavior. G7 requires actual packaged Windows/macOS evidence. All full acceptance rows and the release verdict remain `NOT RUN`/not issued; G1 PASS is not a GO or release-candidate claim.
