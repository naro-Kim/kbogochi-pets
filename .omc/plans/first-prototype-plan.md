# Kbogochi Pets — First Prototype Execution Plan

## Plan control

- **Plan version:** 1.2 — Stage 1 publication status and D-01 deferral recorded
- **Date:** 2026-08-21
- **Phase:** `team-plan`
- **Accountable owner:** Head Manager
- **Product authority:** User / Product Owner
- **Source of truth:** `.omc/specs/deep-interview-kbogochi-pets.md`
- **Team contract:** `docs/agents/README.md` and the five role instructions under `docs/agents/`
- **Target:** One coherent, playable Tauri 2 desktop prototype for Windows and macOS, with a React/TypeScript frontend, one local pet, first-session personalization, a room/care loop, four timed drills, safe local persistence, and consent-gated analytics behavior.

## Current workspace baseline

- Branch: `codex/first-prototype`.
- Remote: `origin` points to `https://github.com/naro-Kim/kbogochi-pets.git`.
- The repository has no commits and no application scaffold yet.
- Present artifacts are the approved product spec, team roster, role instructions, and OMC team state.
- No build, lint, test, package, or runtime command exists until Stage 2 creates the repository foundation.
- Product approvals and reversible technical defaults are recorded under `.omc/decisions/`; remaining open decisions are explicitly gated below and must not be silently encoded in implementation.

## Fixed product boundaries

1. Tauri 2 desktop shell; React, TypeScript, and Vite frontend.
2. One local-first pet; no account, backend, cloud save, multiplayer, or required network.
3. A user-approved colorful pixel-art room on a fixed 320 × 288 logical canvas, using crisp nearest-neighbor scaling; native content width is never less than 320.
4. First ten minutes prioritize name and modular body/color/hair/face/eyes/lips/costume personalization, then room entry.
5. The room exposes Train, Eat, Play, Rest, and Costume plus health, mood, energy, and access to both ability tracks.
6. Four select-and-observe drills: Bullpen Pitching, Tee Batting, Fungo Drill, and Conditioning.
7. Under the user-approved hybrid-care topology, Training, Play, and Rest are mutually exclusive timed activities; Eat is immediate and idle-only; Costume and status remain available during an active activity and Costume has no stat effect.
8. TypeScript owns game rules and deterministic elapsed-time transitions. Rust owns controlled native filesystem access, atomic persistence/recovery, lifecycle/platform behavior, capabilities, and packaging.
9. Active activity timestamps are UTC. Completed activity results are durably applied once and only once, including relaunch after a crash between commit and UI acknowledgement.
10. Analytics is off until explicit consent, never blocks offline use, and must not transmit pet name, appearance, save data, or direct identity.
11. Actual Windows and actual macOS evidence is required for release-candidate claims.

## Decision register and stop gates

| ID | Status and authority | Accountable owner | Approver | Gate / implementation rule |
|---|---|---|---|---|
| D-01 | **Symbolic proposal delivered; product approval deferred:** drill/care numbers, stat ranges, durations, gains/costs, thresholds, Conditioning signs, and progression | Head Manager; Frontend supplies constraints | User / Product Owner — pending | Does not block G1 or Stage 2. Blocks player-visible numeric care at G4 and drill/progression balance at G5. See `.omc/decisions/D-01-game-balance.md`. |
| D-02 | **User-approved:** hybrid care from interview Round 9 — Eat immediate/idle-only; Play and Rest timed; Training/Play/Rest share one slot; Costume/status remain available; Costume has no stat effect | Frontend implements; Designer specifies feedback | User / Product Owner | Topology is fixed for G1/G4. D-01 still gates numeric effects and durations. See `.omc/decisions/D-02-hybrid-care.md`. |
| D-03 | **User-approved:** colorful pixel-art pet room from interview Rounds 12–14 | Designer | User / Product Owner | Direction is fixed for G1/G3. Designer owns reversible palette, sprite, and animation details. See `.omc/decisions/D-03-colorful-pixel-room.md`. |
| D-04 | **User-approved:** fixed 320 × 288 logical canvas and 320 minimum content width from interview Rounds 12–14 | Designer for scale matrix; Rust for native constraints | User / Product Owner | Baseline is fixed for G1/G3/G6; whole-number scaling and letterboxing required. See `.omc/decisions/D-04-canvas-window.md`. |
| D-05 | **Open product/privacy decision:** analytics provider, retention, endpoint, privacy copy, payloads, and retry/deletion | Head Manager | User / Product Owner | Blocks all analytics network capability/transport in G6. Consent state and no-op sink only. |
| D-06 | **Open release decision:** product casing, bundle ID, version, icons, architectures, signing/notarization | Head Manager with Rust + Designer | User / Product Owner | Blocks RC identity and public distribution in G7. |
| D-07 | **Open delivery decision:** supported OS versions, native runners, credentials, date, and capacity | Head Manager | User / Product Owner | Blocks cross-platform RC claims and schedule in G7. |
| D-08 | **Approved reversible technical default:** Unicode-aware pet-name policy and bounded v1 save/schema values | Frontend semantic owner; Rust contract custodian | Head Manager; User may change | Required in canonical schemas/fixtures before G1 and enforced before G2 persistence scaffold. See `.omc/decisions/D-08-contract-bounds.md`. |
| D-09 | **Approved reversible technical default:** single-instance application writer plus in-process serialization and CAS | Rust | Head Manager; User may change | Native contract must specify it at G1; two-process behavior must pass at G2/G7. See `.omc/decisions/D-09-single-writer.md`. |
| D-10 | **Approved reversible technical default:** one pending result at a time, bounded receipts/ledger, exact presentation and retry horizon | Frontend receipt-policy owner; Rust contract custodian | Head Manager; User may change | Receipt shape/fixture required at G1; retention, eviction, retry, and presentation evidence required at G5. See `.omc/decisions/D-10-receipt-ledger-retention.md`. |

Escalate immediately rather than choosing implicitly if a decision affects privacy, destructive data behavior, spending, broadened native permissions, public distribution, product scope, or schedule. D-08 through D-10 are deliberately conservative and reversible; changing them requires a versioned contract/migration assessment and QA update, but not renewed user approval unless the change affects product behavior or risk materially.

## File ownership and collision policy

One role is accountable for every artifact. A partner may review or propose a patch, but only the accountable owner integrates it. Breaking changes require a version bump, changelog note in the owned contract, and notification to all consumers before merge.

| Owner | Exclusive primary paths | Shared-interface responsibility | Must not edit without reassignment |
|---|---|---|---|
| Head Manager | `.omc/plans/**`, `.omc/decisions/**`, `.omc/status/**`, `.omc/handoffs/**` | Scope ledger, decision records, stage status, integration/release recommendation | Product implementation, design assets, QA verdicts |
| Frontend & Gameplay Engineer | `package.json`, lockfile, `index.html`, `vite.config.*`, `tsconfig*.json`, `eslint.config.*`, `src/**` except `src/assets/pixel/**`, frontend/component/domain unit tests, `.github/workflows/frontend.yml` | TypeScript game meaning, deterministic transition proposals/fixtures, typed Tauri adapter; submits machine-contract changes to Rust | `src-tauri/**`, `docs/contracts/**`, design source/assets, independent QA reports |
| Tauri/Rust Platform Engineer | `src-tauri/**`, `docs/architecture/native-boundary.md`, **all `docs/contracts/**`**, `.github/workflows/native.yml`, `.github/workflows/release.yml` | Sole machine-contract custodian: JSON Schemas, IPC schemas, cross-language fixtures, native errors, persistence envelope, recovery/migration fixtures | TypeScript game formulas, visual assets, QA verdicts |
| UX & Pixel Designer | `docs/design/**` including **`docs/design/asset-manifest.json`**, `src/assets/pixel/**`, product icon/art source files | Visual tokens, wireframes, sole hand-authored asset manifest, layer recipes, interaction and scale matrix | React/Rust implementation, `src/assets/manifest.json`, game balance, QA verdicts |
| QA & Release Verifier | `docs/testing/**`, `tests/e2e/**`, `.github/workflows/qa.yml`, evidence attachments outside implementation paths | Acceptance matrix, independent smoke/e2e specifications, defect reports, release verdict | Production fixes that the same verifier approves |

Canonical path rules are strict: end-to-end tests live only at `tests/e2e/**` (never `e2e/**`); the only hand-authored asset manifest is `docs/design/asset-manifest.json` (never `src/assets/manifest.json`); and every machine-readable save/IPC schema and cross-language fixture lives under `docs/contracts/**` (never root `contracts/**`). A derived build copy must be generated, labelled, and never hand-edited or reviewed as a second source of truth. Root-level files not assigned above (`README.md`, `.gitignore`, editor settings, shared CI policy) are assigned per task before creation. Stage 2 assigns `README.md` and `.gitignore` to Frontend; dependency/security changes under `src-tauri` remain Rust-owned. No agent may reformat or mechanically rewrite another role's active paths.

## Contract sequence

```text
Approved product decisions
  -> Designer visual contract + QA acceptance matrix
  -> Frontend semantic domain proposal + deterministic vectors
  -> Rust-custodied canonical machine contracts/fixtures + native boundary
  -> Frontend/Rust vertical-slice integration
  -> QA independent evidence
  -> owning-role fix
  -> QA retest
  -> Head Manager recommendation
```

## Staged task ledger

### Stage 0 — Plan and assignment lock

**Purpose:** Establish one executable team sequence before product files are authored.

| Task | Owner / model | Dependencies | Output | Verifier |
|---|---|---|---|---|
| P0.1 Inspect source spec, team contracts, Git baseline, and open decisions | Head Manager / `gpt-5.6-sol xhigh` | None | This plan's baseline, boundaries, and decision gates | QA checks traceability in P1.1 |
| P0.2 Publish role assignments, file ownership, dependencies, and exact handoffs | Head Manager / `gpt-5.6-sol xhigh` | P0.1 | This plan and `.omc/handoffs/team-plan.md` | QA checks no unowned release criterion |
| P0.3 Dispatch the four authoring/verification lanes | Head Manager | P0.2 | Bounded assignments using the template in `docs/agents/README.md` | Head Manager records acknowledgements; no implementation approval implied |

**Gate G0:** Plan names exactly one owner and an independent verifier for every release-critical outcome; all open product decisions have a stop gate. No code is required for G0.

### Stage 1 — Product, visual, domain, native, and QA contracts

**Purpose:** Stabilize the interfaces that parallel implementation will consume.

**Publication snapshot:** P1.1 through P1.7b outputs are published. P1.4 is delivered as the symbolic D-01 approval proposal, with Product Owner approval intentionally deferred to the visible G4/G5 gates. P1.8 now awaits only completion/classification of the canonical D-08/D-10 fixture corpus and the independent QA/G1 recheck; cross-owner interface acceptance and the pending-receipt invariant are already recorded as passing.

| Task | Owner / model | Dependencies | Files | Required output and evidence | Verifier |
|---|---|---|---|---|---|
| P1.1 **PUBLISHED** — requirements-to-evidence matrix | QA / `gpt-5.6-sol high` | G0, D-02, D-04, D-08–D-10 | `docs/testing/acceptance-matrix.md` | Every acceptance criterion plus care effects, first-save draft retention, stale-revision reload/re-evaluation, lost-response retry, D-08 limits, D-09 two-process behavior, and D-10 retention/eviction/presentation mapped to exact evidence slots | Head Manager checks coverage only; QA retains verdict ownership |
| P1.2 **PUBLISHED** — 320 × 288 UX and first-session flow | Designer / `gpt-5.6-terra high` | G0, D-03, D-04 | `docs/design/ux-spec.md`, `docs/design/wireframes/**` | Setup-to-room flow, safe regions, hit targets, states, whole-number scale matrix, accessibility/fallback notes; objective clean-profile ten-minute and discoverability checklist with a 100% required-control pass rule | QA checks observability and acceptance examples |
| P1.3 **PUBLISHED** — pixel system and asset contract | Designer | P1.2 | `docs/design/tokens.md`, `docs/design/asset-manifest.json`, `docs/design/layer-recipes.md` | Stable IDs, paths, dimensions, formats, pivots, anchors, z-order, palettes, frame counts, source/placeholder status | Frontend checks implementability; QA independently verifies completeness |
| P1.4 **DELIVERED / APPROVAL DEFERRED TO G4/G5** — symbolic game-balance proposal | Head Manager, informed by Frontend | G0, D-02 fixed topology | `.omc/decisions/D-01-game-balance.md` | Symbolic worksheet and canonical fixture-only proof profile delivered; no fixture number is product balance; Product Owner approval required before visible G4/G5 values | User / Product Owner at G4/G5, not G1 |
| P1.5 **PUBLISHED AND ACCEPTED** — TypeScript semantic domain proposal | Frontend / `gpt-5.6-terra high`; architecture review `sol/high` | P1.1, D-02, D-08, D-10; D-01 remains symbolic | `docs/product/frontend-domain-contract.md`, `.omc/handoffs/frontend-domain.md`, `.omc/reviews/frontend-contract-acceptance.md` | Pet/appearance/conditions/abilities/activity states, invariants, bounds, UTC rules, stable IDs, deterministic vectors, and explicit canonical adapter mapping accepted | Rust mapping published; QA contract review recorded |
| P1.6 **PUBLISHED** — canonical machine/native contract | Rust / `gpt-5.6-sol high` | P1.5, D-08–D-10 | `docs/architecture/native-boundary.md`, `docs/contracts/save/**`, `docs/contracts/ipc/**` | Minimal commands, explicit errors, revision/CAS, D-08 limits, D-09 single-writer rule, D-10 retention/eviction, recovery/capabilities, capped-result and corrected pinned-receipt fixtures | Frontend accepts mapping; QA review passes shape/interface and awaits boundary corpus recheck |
| P1.7a **PUBLISHED** — approved visual/scale matrix | Designer | D-03, D-04, P1.2 | `docs/design/**` | Colorful pixel room; fixed 320 × 288 logical canvas; minimum 320 content width; approved whole-number scales and letterboxing | QA matrix coverage published |
| P1.7b **PUBLISHED** — native window constraints | Rust | D-04, P1.7a | `docs/architecture/native-boundary.md` | Native min-size/scaling behavior maps exactly to the approved matrix without broad capability | Frontend integration contract and QA checks published |
| P1.8 **IN PROGRESS — FIXTURE/QA RECHECK ONLY** | Head Manager | Published P1.1–P1.7b | Canonical generated D-08/D-10 boundary corpus plus updated independent QA/G1 verdict | Deterministic fixture corpus classifications pass; no remaining contract contradiction or unowned blocker | Independent QA then critic recheck |

**Gate G1:** P1.1–P1.7b are published. D-01's symbolic proposal satisfies P1.4 and product approval is explicitly deferred to visible G4/G5 balance; it does not block G1 or Stage 2. G1 now awaits only the complete deterministic D-08/D-10 boundary corpus, QA classification/review, and final independent PASS. Contract conflicts, alternate canonical paths, undocumented formulas, arbitrary native paths, fixture gaps, or an unacknowledged independent recheck fail the gate. Stage 2 must not start before that PASS.

### Stage 2 — Repository foundation

**Purpose:** Create a reproducible Tauri/React/Vite foundation without feature scope.

| Task | Owner | Dependencies | Files | Acceptance evidence | Verifier |
|---|---|---|---|---|---|
| P2.1 Scaffold React/TypeScript/Vite, router, Zustand, lint/typecheck/unit/component tooling | Frontend | G1 interface shape; visual assets may still be placeholders | Frontend-owned root files and `src/**` | Clean install; dev app renders a typed route shell; lint, typecheck, and empty test harness pass | QA reruns documented commands |
| P2.2 Scaffold minimal Tauri 2 shell and capability baseline | Rust | P2.1 package scripts, P1.6 | `src-tauri/**` | Desktop app launches; no shell/process/arbitrary filesystem/network permission; capability inventory matches contract | QA/security review of manifest and launch evidence |
| P2.3 Add split CI lanes and contributor commands | Frontend for frontend lane; Rust for native/release lane; QA for QA lane | P2.1-P2.2 | Owned workflow paths, `README.md` | CI-equivalent commands are documented and reproducible | QA runs locally or cites CI evidence |
| P2.4 Implement and prove single-writer startup behavior | Rust | D-09, P2.2 | `src-tauri/**`, native integration evidence | Two simultaneous launches against one app-data directory yield exactly one writer; second launch activates/exits without mutation; in-process commits remain serialized and CAS protected | QA independently executes two-process test on each available target OS |

**Gate G2:** Fresh checkout/install produces a running desktop route shell and all lint/typecheck/test commands pass. D-08 bounds are enforced by both contract validators. D-09 two-process evidence proves exactly one writer; an in-process mutex alone fails. The native boundary exposes no unreviewed broad capability. No product-flow claim is made yet.

### Stage 3 — Personalization vertical slice

**Purpose:** Deliver the attachment-first first session and persist one pet into the room.

| Task | Owner | Dependencies | Files | Acceptance evidence | Verifier |
|---|---|---|---|---|---|
| P3.1 Produce versioned setup/room placeholder-quality pixel assets | Designer | G1, D-03 approval or explicit placeholder waiver | `src/assets/pixel/**`, manifest updates | All body/color/hair/face/eyes/lips/costume combinations have deterministic layers and anchors | QA visual checklist; Frontend integration screenshots returned to Designer |
| P3.2 Implement pure pet/appearance model and validation | Frontend | P1.5, P3.1 manifest, D-08 | `src/domain/**` and frontend unit tests | Exact valid/invalid Unicode names, byte/grapheme boundaries, IDs/lists, and deterministic serialization vectors; no React/Tauri dependency | QA reruns boundary tests and checks canonical fixture traceability |
| P3.3 Implement setup, modular preview, confirmation, and room entry | Frontend | P1.2-P1.3, P3.2 | Routes/components/state under `src/**` | Click, hover, focus, validation, empty/error/loading states; failed first save keeps the full draft and stays in Setup with Retry; ten-minute/checklist protocol passes | QA manual first-session workflow and component tests |
| P3.4 Implement versioned one-pet load/commit with safe first-save and retry semantics | Rust | P1.6, P3.2 fixture, D-08, D-09 | `src-tauri/**`, Rust tests and persistence fixtures | Missing/valid save, exact bounds, stale revision, malformed/oversized input, interrupted write, backup/recovery, and same-transition lost-response replay tests | QA runs tests and recovery cases independently |
| P3.5 Integrate frontend adapter with native persistence/recovery UX | Frontend, consuming Rust contract | P3.3-P3.4 | Typed adapter/components under `src/**` | Normal restart returns the pet; first-save failure retains draft; revision conflict reloads and re-evaluates; lost response retries the same transition ID and accepts committed state; no silent reset | QA packaged/dev restart, CAS, and lost-response smoke; Rust reviews command use only |

**Gate G3:** A clean-profile user passes the fixed ten-minute and required-control checklist, creates/customizes one pet, enters the room, and recovers the same state after restart. Failed first save retains the draft; stale revision reloads/re-evaluates; lost response reuses the transition ID without duplication. Designer examples pass. Corrupt or incompatible data is preserved and surfaced, never silently erased.

### Stage 4 — Room and care loop

**Purpose:** Make the pet's home and core care actions understandable and internally consistent.

| Task | Owner | Dependencies | Files | Acceptance evidence | Verifier |
|---|---|---|---|---|---|
| P4.1 Finalize room/care states and feedback assets | Designer | G3, D-02, D-03 | Design docs and `src/assets/pixel/**` | Header/footer, ability detail, immediate Eat feedback, timed Play/Rest states, completion receipt presentation, and Costume no-stat feedback | QA visual matrix |
| P4.2 Implement conditions, both ability tracks, care transitions, and one-active-activity invariant | Frontend | D-01 values, D-02 topology, D-08, D-10, P1.5, P4.1 | Domain/data/tests under `src/**` | Pure tests show durable immediate Eat effects; timed Play/Rest completion effects and receipts; Training/Play/Rest exclusion; Eat disabled during active activity; Costume persistence with no stat effect; bounds and invalid transitions | QA boundary/receipt tests |
| P4.3 Implement room header/footer, care interactions, costume, and ability detail | Frontend | P4.1-P4.2 | React routes/components | All top-level actions discoverable; health/mood/energy and both tracks accessible; visual/accessibility states match contract | QA room/care workflow |
| P4.4 Persist all new care/condition/ability fields using unchanged rule ownership | Rust | P4.2 schema contract | Native schema/migration/tests | Round-trip/migration fixtures preserve all fields; Rust contains no care formulas | QA fixture and restart verification |

**Gate G4:** Room actions and condition/ability views meet D-02. QA evidence covers Eat's durable immediate effect, Play/Rest timed completion effects and canonical receipts, Costume persistence with no stat effect, availability reasons, and normal restart. The Product Owner has approved the D-01 care/range/initialization subset before any player-visible numeric effect; fixture-only values cannot satisfy G4. No rule is duplicated in Rust.

### Stage 5 — Timed training vertical slice

**Purpose:** Deliver all four real-world drills and exactly-once closed-app resolution.

| Task | Owner | Dependencies | Files | Acceptance evidence | Verifier |
|---|---|---|---|---|---|
| P5.1 Finalize training catalog/result interaction and visual states | Designer | Product Owner-approved D-01 training subset, G4 | Design docs, assets, manifest | Available/active/complete/result states never imply a dexterity mini-game; copy reflects only approved values | QA visual/workflow checks |
| P5.2 Implement four drills as typed data and deterministic transitions | Frontend | Product Owner-approved D-01 training subset, D-08, D-10, P1.5 | `src/domain/drills/**`, fixtures, tests | Exact IDs, approved durations/gains/costs/caps; injected clock; `<`, `==`, `>` boundaries; canonical receipt records `definitionId`, requested/effective deltas, capped keys; invalid/repeat/limit cases | QA reruns deterministic suite and shared fixture |
| P5.3 Implement training catalog, countdown/status, resume, and result acknowledgement UI | Frontend | P5.1-P5.2, D-10 | Routes/components/adapters | Start persists UTC times; active state survives navigation; unacknowledged result blocks new mutation and is shown before room; recovery-only multiple pending receipts are presented oldest-first; acknowledgement is durable | QA critical workflow and relaunch/presentation matrix |
| P5.4 Implement durable compare-and-commit path for activity completion | Rust | P5.2 transition fixtures, P1.6, D-10 | Native commands/canonical schemas/tests | Matching unresolved activity/revision preconditions; one transition stores applied outcome and terminal receipt; ledger remains at most 64 total, never evicts active/pending subject records, and returns typed capacity without mutation when no safe eviction exists; post-eviction replay cannot mutate | QA crash/relaunch, eviction, and duplicate-reward matrix |
| P5.5 Integrate frontend startup/resume resolution against the canonical native fault contract | Frontend | P5.3-P5.4 | Frontend-owned application/adapters | Evidence consumes Rust fault fixtures for before-write, interrupted temp write, after-commit/before-ack, and immediate relaunch; no second reward | QA independent fault/relaunch testing |

**Gate G5:** The Product Owner has approved the complete D-01 training/progression subset; fixture-only values cannot satisfy G5. All four drills are data-driven and selectable. Closing the app does not pause elapsed time. At `now >= completesAt`, requested/effective/capped results and `definitionId` are durably recorded. D-10 presentation, acknowledgement, receipt eviction, ledger retry horizon, and post-eviction structural no-mutation behavior pass. Repeated startup, retry, or post-commit/pre-ack relaunch never duplicates gains/costs; all automated boundary tests pass.

### Stage 6 — Hardening, accessibility, resize, recovery, and analytics boundary

**Purpose:** Address failure states and acceptance gaps without broadening prototype scope.

| Task | Owner | Dependencies | Files | Acceptance evidence | Verifier |
|---|---|---|---|---|---|
| P6.1 Validate full visual scale/resize/accessibility matrix | Designer supplies expected matrix; Frontend implements | G5, D-03, D-04 | Owned design/frontend paths | Fixed colorful 320 × 288 surface remains crisp at every approved whole-number scale; 320 minimum width, keyboard focus, critical controls, and letterbox/fallback pass | QA actual-build screenshots and checks |
| P6.2 Complete corrupt/newer/interrupted save recovery UX and migrations | Rust owns persistence; Frontend owns UX | G5 | Respective native/frontend paths | Original data preserved; recovery choices explicit; migration and reset require documented behavior; no silent destruction | QA destructive-risk and migration suite |
| P6.3 Implement consent, persistent opt-out, anonymous-ID reset, and local event queue boundary | Frontend for policy/UI/domain; Rust only if controlled persistence contract requires it | D-05 or local-only safe default, G5 | Respective owned paths | Before consent: zero queued/transmitted events; denied/offline flow fully functional; forbidden payload fields rejected | QA traffic/storage inspection and offline checks |
| P6.4 Add network transport only if D-05 is fully approved | Rust/native owner after Head Manager approval | D-05 explicit approval | Reviewed native contract/capability files | Endpoint allowlist, retention/privacy traceability, queue behavior, deletion, no secrets in frontend/save/logs | QA privacy/network tests plus security review |
| P6.5 Run dependency and native-capability review | Rust; independent QA/security reviewer | G5 | Evidence in `docs/testing/**` | Pinned dependencies, advisories reviewed, CSP/capability exceptions documented | QA/security verdict |

**Gate G6:** Recovery paths are non-destructive; accessibility and pixel scaling checks pass; analytics is disabled before consent and offline-safe. If D-05 remains unresolved, no network capability or transmission may ship, and the limitation is explicit rather than simulated.

### Stage 7 — Packaging and release candidates

**Purpose:** Produce identifiable Windows and macOS artifacts and collect native-platform evidence.

| Task | Owner | Dependencies | Files/artifacts | Acceptance evidence | Verifier |
|---|---|---|---|---|---|
| P7.1 Lock identity/version/platform/signing matrix | Head Manager with Rust + Designer proposal, User approval | D-06, D-07, G6 | Decision records and package metadata | Name, bundle ID, version, icons, targets, signing/notarization status, supported OS matrix | QA checks artifact identity |
| P7.2 Build Windows release candidate on Windows | Rust | P7.1 | Tauri artifact + checksum + build log | Native toolchain/architecture recorded; install/launch/save/reload/training/uninstall expectation smoke complete | QA repeats on actual Windows |
| P7.3 Build macOS release candidate on macOS | Rust | P7.1 | Tauri artifact + checksum + build log | Native toolchain/architecture recorded; install/launch/save/reload/training smoke complete; signing/notarization/stapling explicit | QA repeats on actual macOS |
| P7.4 Publish RC notes and known limitations | Head Manager, inputs from all roles | P7.2-P7.3 | `.omc/status/rc-summary.md` | Build IDs, checksums, evidence paths, known gaps, decisions/waivers, rollback/reset warnings | QA validates statements against evidence |

**Gate G7:** Installable, uniquely identified artifacts exist for Windows and macOS. Each has native build metadata and actual-platform smoke evidence. Unsigned artifacts are labelled; missing signing credentials may block public distribution but not an explicitly unsigned internal prototype. Missing actual-platform functional evidence blocks the release-candidate claim.

### Stage 8 — Independent verification and release recommendation

**Purpose:** Close only from evidence, using the bounded fix loop.

| Task | Owner | Dependencies | Output | Acceptance evidence |
|---|---|---|---|---|
| P8.1 Execute full acceptance matrix against exact RC build IDs | QA | G7 | Completed `docs/testing/acceptance-matrix.md`, platform reports, attachments | Pass/fail/not-run, platform, build ID, tester/date, path, retest status for every criterion |
| P8.2 File reproducible defects and route each to one owner | QA, routing by Head Manager | P8.1 | Defect reports under `docs/testing/defects/**` | Severity, environment, build ID, steps, expected/actual, evidence, owner |
| P8.3 Fix and independently retest, maximum three team-fix loops | Owning author; QA retests | P8.2 | New build ID and retest evidence | No author self-approves; failed retests return to same owner or escalate |
| P8.4 Publish GO / CONDITIONAL GO / NO-GO | QA | Completed matrix or exhausted/blocked loop | Independent verdict | Exact conditions to change verdict and all platform gaps stated |
| P8.5 Make release recommendation to User | Head Manager | P8.4 | Recommendation, not self-approval | Scope, evidence, risks, waivers, decisions, and QA verdict accurately represented |

**Gate G8:** Zero unowned blockers; core automated suites pass; first-launch draft retention, customization, bounds, CAS/lost-response retry, save/reload/recovery, hybrid care, training, receipt/ledger retention, concurrent-launch, and pixel-scale workflows pass. No data loss, duplicate rewards, pre-consent analytics, or widened capability blocker remains; actual Windows and macOS evidence exists. A QA NO-GO can be overridden only by an explicit user-approved waiver that records the exact risk and missing evidence.

## Exact role handoffs

Every handoff must include: source spec/decision IDs, contract version, dependency status, changed files, build/fixture ID, commands and output summary, acceptance evidence path, known gaps/risks, requested action, and next owner. The receiver must acknowledge contract version and either accept or return a reproducible mismatch.

### Head Manager → all roles

- Send the current stage/task ID, objective, spec sections, fixed constraints, relevant D-IDs, owned paths, out-of-scope paths, required output, evidence gate, model/effort, and named verifier.
- Send contract versions and dependency readiness; never dispatch implementation against an unstated pending decision.
- Receive decisions, evidence, blockers, and next-owner request; update the plan/decision/status ledger only.

### Designer → Frontend

- Deliver versioned UX spec, tokens, wireframes, visual state matrix, canonical `docs/design/asset-manifest.json`, layer recipes, actual asset paths, source/placeholder status, safe combinations, anchors, z-order, scaling rules, hit targets, and acceptance examples. No consumer may hand-author a second manifest.
- Frontend returns an implementation screenshot at each approved scale plus any cropping, anchor, format, or state gap. Designer revises only design-owned files.

### Designer → Rust and QA

- To Rust: window min/max proposal, scaling/letterbox behavior, icons and platform asset requirements; Rust returns platform feasibility and packaging constraints.
- To QA: exact expected states/screenshots/checklist for setup, room, customization combinations, focus/hover, timed states, result states, and fallback/error states.

### Frontend → Rust

- Deliver a versioned semantic proposal: serializable meaning, activity invariants, stable IDs, D-08 limits, UTC format, deterministic transition vectors, D-10 receipt/ledger behavior, revision/precondition needs, command use cases, and recovery UX needs. The receipt must match the authoritative game-system shape: `definitionId` plus requested/effective/capped `AppliedOutcome`.
- Rust rejects ambiguous formulas or duplicated rule ownership, then integrates the accepted machine shape and shared fixtures under its sole canonical `docs/contracts/**` ownership. Frontend does not directly create a competing contract path.

### Rust → Frontend

- Deliver the canonical `docs/contracts/**` version, request/response/error variants, revision semantics, schema/migration behavior, lifecycle trigger, recovery states, D-08 limits, D-09 single-writer behavior, D-10 retention/retry semantics, capability inventory, and fixtures for valid receipt, missing/valid/stale/corrupt/interrupted/newer saves.
- Announce a breaking change before editing; Frontend acknowledges and updates only its adapter after contract acceptance.

### Frontend → Designer and QA

- To Designer: supported formats, component constraints, scale screenshots, missing interaction states, and any implementation variance requiring approval.
- To QA: build ID, route/workflow map, test hooks, deterministic fixtures, exact commands/output, known gaps, and reproduction steps. QA owns all `tests/e2e/**` files and verifies independently.

### Rust → QA

- Deliver native test output, toolchain/OS/architecture, canonical schema/migration fixtures, D-09 two-process results, corruption/interruption/repeat-resolution and D-10 eviction cases, capability diff, build commands, artifact paths/checksums, and signing/notarization status.
- Do not label a platform verified; QA assigns platform status after actual-platform testing.

### QA → authoring role → Head Manager

- QA sends each defect to exactly one owner with severity, environment, build/contract version, exact steps, expected/actual behavior, and evidence path.
- The owner returns a new build/fixture ID, changed files, commands/output, risk, and requested retest. A different QA context retests and records status.
- QA sends the complete evidence matrix, prioritized defects, platform gaps, and verdict to Head Manager. Head Manager reports the verdict faithfully to the User.

## Planned command matrix

These commands become required after Stage 2. Their exact script names may be refined during scaffolding, but any change must be documented in `README.md` and the QA matrix.

| Purpose | Command | Stage/gate |
|---|---|---|
| Install locked frontend dependencies | `pnpm install --frozen-lockfile` | G2 onward |
| Frontend lint | `pnpm lint` | G2 onward |
| TypeScript check | `pnpm typecheck` | G2 onward |
| Unit/component/domain tests | `pnpm test -- --run` | G2 onward |
| Critical UI smoke tests | `pnpm exec playwright test tests/e2e` | G3 onward |
| Rust format check | `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check` | G2 onward |
| Rust lint | `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` | G2 onward |
| Rust native tests | `cargo test --manifest-path src-tauri/Cargo.toml` | G2 onward |
| Integrated desktop development run | `pnpm tauri dev` | G2 onward |
| Native release build on target OS | `pnpm tauri build` | G7 |
| Patch hygiene | `git diff --check` | Every handoff |
| Scope/evidence inspection | `git status --short` | Every handoff |

QA must record exit code, environment, build/commit identity when available, and output/evidence path. Tests use injected clocks and temporary app-data directories; no timing test may sleep or depend on the wall clock. Packaging evidence must be produced on the target OS, not inferred from another platform.

## Risk register

| Risk | Trigger/evidence | Owner | Mitigation | Release effect |
|---|---|---|---|---|
| R-01 Duplicate rewards after crash/relaunch | Repeated result changes stats twice | Frontend + Rust, verified by QA | Stable activity ID, revision/precondition, one durable transition, committed-result/no-op retry, fault-point tests | Immediate NO-GO |
| R-02 Save loss/corruption | Interrupted write, migration, or invalid input overwrites original | Rust | Atomic sibling temp, serialized writes, backup/recovery, strict validation, preserve original | Immediate NO-GO |
| R-03 TypeScript/Rust rule drift | Reward/care formula appears in Rust or schemas diverge | Head Manager | Versioned contracts, deterministic shared fixtures, explicit ownership | Blocks integration gate |
| R-03A Competing contract/asset/e2e paths | A hand-authored `contracts/**`, `src/assets/manifest.json`, or `e2e/**` appears | Head Manager | Enforce only `docs/contracts/**`, `docs/design/asset-manifest.json`, and `tests/e2e/**`; derived copies are generated and labelled | Blocks G1/G2 |
| R-04 Pixel blur/clipping on resize | Fractional scaling or hidden critical control | Designer + Frontend | 320 × 288 logical canvas, approved whole-number scales, letterbox/fallback matrix | Blocks visual acceptance |
| R-05 Asset pipeline exceeds capacity | Missing combinations/animations or tool cost | Designer | Placeholder/source status, strict MVP animation budget, reusable layer recipes; escalate cost | May reduce polish, not required behavior without approval |
| R-06 Unapproved native privilege | Broad filesystem/shell/process/network capability | Rust | Custom narrow commands, capability inventory/diff, security review | Immediate NO-GO |
| R-07 Pre-consent or identifying analytics | Event queued/sent before consent or contains forbidden fields | Frontend + Rust | Default-off state, payload allowlist, local-only boundary until D-05, traffic/storage tests | Immediate NO-GO |
| R-08 Missing Windows/macOS environment | No actual-platform build/test evidence | Head Manager + Rust + QA | Identify runners early, record architecture/toolchain, keep unsigned internal path explicit | Blocks RC/release claim |
| R-09 Signing/notarization unavailable | Missing certificates/identity | User + Rust | Decide internal unsigned vs public signed target; label artifacts | Blocks public distribution, may permit internal prototype |
| R-10 Scope expansion | Backend, multiple pets, full drill catalog, mini-games, updater, stores | Head Manager | Reject or log explicit user-approved scope/schedule change | Replan required |
| R-11 Unapproved balance values | UI ships arbitrary numeric durations/effects despite D-02 approved topology | Head Manager | D-01 is symbolic/test-only through Stage 2; obtain explicit Product Owner tables before visible G4/G5 balance | Blocks G4/G5; does not block G1/G2 |
| R-12 Accessibility/focus debt | Click-only controls lack visible focus/labels | Designer + Frontend | State matrix, semantic controls, component checks, QA keyboard pass | Blocks critical-flow acceptance |
| R-13 Dependency/toolchain instability | Tauri/plugin advisory or incompatible versions | Rust | Pin lockfiles, audit, document toolchains, minimize plugins | Severity-dependent; security issue blocks release |
| R-14 Multiple writers | Two processes can mutate one save | Rust | D-09 single-instance enforcement, in-process serialization, CAS, and two-process QA | Immediate NO-GO |
| R-15 Receipt/ledger eviction breaks retry safety | Pending result is evicted, replay reapplies, or retry guarantee is overstated | Frontend + Rust | D-10 blocks mutation while pending, pins relevant ledger entries, bounds history, and defines post-eviction structural no-mutation | Immediate NO-GO for duplicate/lost pending result |

## Defect routing and fix loop

1. QA assigns severity: Blocker (data loss/security/install/duplicate reward), Critical (core acceptance flow impossible), Major (important incorrect behavior with workaround), Minor (non-blocking polish).
2. Head Manager assigns exactly one owner by file/outcome boundary; cross-boundary defects are split unless one atomic contract change is required.
3. Owner fixes only owned paths and hands back a new build/fixture identity plus evidence.
4. QA independently retests. Failed retest reopens the same defect with new evidence.
5. After three team-fix loops, remaining Blocker/Critical defects or missing platform evidence are escalated to the User with a QA NO-GO; the Head Manager does not silently extend, waive, or self-approve.

## Prototype completion definition

The prototype is complete only when all of the following are true:

- G0 through G8 have evidence, or any exception has an explicit user-approved waiver with risk and missing evidence.
- A new user can personalize one pet and reach the recognizable room within ten minutes.
- Train, Eat, Play, Rest, Costume, shared conditions, and both ability tracks are discoverable and behave according to approved V1 rules.
- Four drills are data-driven; training persists UTC timestamps, progresses while closed, and resolves exactly once.
- One-pet save/recovery behavior survives normal restart and fails non-destructively on corrupt/interrupted/incompatible input.
- Automated simulation, timestamp-boundary, duplicate-resolution, frontend, and native tests pass.
- Analytics is default-off, consent-gated, offline-safe, and excludes forbidden personal/save payloads; no transport exists without D-05 approval.
- Actual Windows and macOS artifacts and platform evidence are attached to the same RC identities.
- QA has issued an independent verdict and no release-blocking outcome is unowned.
