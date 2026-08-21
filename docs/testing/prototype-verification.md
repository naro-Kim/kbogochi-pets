# Kbogochi Pets — Independent Prototype Verification

> **Historical evidence notice (asset delivery superseded):** This report describes an older immutable build. Later commits added `src/assets/pixel/**`; consequently QA-010's “no files exist” observation is not a current inventory statement. The original finding remains below as evidence for that build. A new verification must still prove actual runtime consumption, integer rendering, accessibility, and packaged-platform visuals.

## Verdict

**NO-GO** for the first prototype at commit `b78c7db2b60c57cf10295f2a9aab85e711917702`.

The candidate has useful domain and native foundations: the five checked-in frontend tests pass, all 12 Rust tests pass, browser development persistence survives reload, a timed Bullpen activity resolved after the browser session was closed, the pending receipt applied once in that normal path, and the source boundary has no analytics/network implementation or broad native capability. Those results do not clear the prototype gate. The 320 × 288 first-session workflow clips its navigation controls, the frontend does not implement the required same-transition lost-response protocol, unsafe recovery states expose reset, the retry horizon is incorrect when older pinned ledger entries survive eviction, macOS `.app` packaging fails, and Windows plus packaged macOS evidence is absent.

## Verification identity

| Field | Value |
|---|---|
| Branch / requested build | `codex/first-prototype` / `b78c7db` |
| Production-tree identity | No production-file diff from `b78c7db` at verification time; later commits contain review/handoff documents only |
| Frontend package | `kbogochi-pets` `0.1.0`; `pnpm@10.15.0` declared |
| Native package | `kbogochi-pets` `0.1.0`; Tauri 2 development identity `com.kbogochi.pets.development` |
| Tester / date | Independent QA & Release Verifier / 2026-08-21 KST |
| Host | macOS 26.5.2 build 25F84, Apple Silicon arm64, Darwin 25.5.0 |
| Toolchain observed | Node 26.0.0, npm 11.16.0, rustc 1.98.0, cargo 1.98.0; full Xcode unavailable (Command Line Tools only) |
| Unbundled debug executable | `src-tauri/target/debug/kbogochi-pets`, SHA-256 `d15daa4c29814e3a8e3d930ba801ce9f5501e5cd698d891783fa61a4a26343ba` |
| Configured icon | `src-tauri/icons/icon.png`, 1254 × 1254 RGBA, SHA-256 `9c4d0f4d408a40f8dfc8811c78f44add986cb785fbca8497efbbd39b34c2ced8` |
| Evidence boundary | Source/unit/web-development and limited unbundled macOS process evidence only. No Windows evidence and no successfully packaged macOS artifact. |

Status vocabulary follows `docs/testing/README.md`: `PASS`, `FAIL`, `BLOCKED`, and `NOT RUN`. A passing evidence slice does not imply that a criterion requiring additional evidence classes passes overall.

## Command results

| Command or check | Result | Evidence |
|---|---|---|
| `npm run lint` | **FAIL** | ESLint traverses generated `src-tauri/target/.../tauri-codegen-assets/*.js` and reports `Parsing error: Unexpected character '�'`. The result is build-order dependent because `src-tauri/target` is not ignored. |
| `npm run typecheck` | PASS | Exit 0; no TypeScript diagnostics. |
| `npm run test:run` | PASS | 3 files, 5 tests: 3 domain, 1 adapter, 1 first-session component test. |
| `npm run build` | PASS | Vite production web build completed; 128 modules transformed. |
| `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check` | PASS | Exit 0. |
| `cargo check --manifest-path src-tauri/Cargo.toml --all-targets` | PASS | Exit 0. |
| `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` | PASS | Exit 0; no warnings. |
| `cargo test --manifest-path src-tauri/Cargo.toml` | PASS | 10 Rust unit tests plus 2 contract-fixture tests; 12/12 passed. |
| `./node_modules/.bin/tauri build --debug --no-bundle` | PASS | Unbundled debug executable was rebuilt and hashed above. This is not a packaged application result. |
| `pnpm exec playwright test tests/e2e` | **NOT RUN / unavailable** | `tests/e2e/**`, `playwright.config.ts`, the Playwright package, and `node_modules/.bin/playwright` are absent. |
| `npx --yes pnpm@10.15.0 exec tauri build --debug --bundles app` | **FAIL** | Lead reproduction reached bundling and failed with `Failed to create app icon: No matching IconType` while creating `src-tauri/target/debug/bundle/macos/Kbogochi Pets (Development).app`. Independent read-only inspection found the sole configured icon is 1254 × 1254 and the output `.app` is only a partial directory, not an artifact. |

## Independently reproduced runtime observations

### Browser development build

- At an exact 320 × 288 browser viewport, Setup step 1 fits with no clipped control.
- After advancing to customization, `.setup-main` ends at logical y `312.34`. The Costume group extends past y `288`, and Back/Review occupy y `294.34`–`312.34`. The canvas and viewport use `overflow: hidden`; the controls are not visible or normally operable. This directly fails the minimum-size critical flow.
- At 640 × 576, personalization can proceed. The UI exposes body preset/type, color, hair, face, eyes, lips, jersey, and cap, but not the required handheld choice. The review shows only the jersey among costume slots.
- Room entry and a normal browser reload preserve the selected visible appearance and condition/stat state. The Room does not visibly show the pet name and does not present separate Pitching/Position-player entry labels.
- Training renders all four named drills: Bullpen Pitching, Tee Batting, Fungo Drill, and Conditioning. Source review shows they are iterated from one catalog array, but the records do not contain `definitionVersion`; `startActivity` hard-codes version `1`.
- Bullpen Pitching was started, the browser tab was closed for longer than its 30-second prototype duration, and a new tab was opened. Bootstrap resolved the saved UTC activity and displayed one pending result with Velocity `+2`, Control `+2`, Movement `+1`, Pitching Stamina `+1`, Energy `-8`, and Mood `+1`.
- Before acknowledgement, Eat/Play/Rest/Costume were disabled and the result dialog blocked normal interaction. Train remained enabled in the DOM behind the modal, contrary to the required visibly disabled all-mutation state.
- Acknowledgement changed the state once. Ability values became Velocity 62, Control 62, Movement 61, and Pitching Stamina 61; a later reload did not re-present or reapply the receipt. This passes only the normal browser-development path, not native lost-response/crash/fault idempotency.
- Idle Eat changed Health 60→65, Mood 61→64, and Energy 52→60, created no visible activity/receipt, and survived reload in the browser-development adapter.
- Integer scale selection produced 320 × 288 at viewport 320 × 288, 640 × 576 at 640 × 576, and 960 × 864 at 960 × 864. At the specified 639 × 575 boundary, the scale remains 1 but the canvas origin is `(159.5, 143.5)`, a subpixel translation that conflicts with the pixel-grid intent and needs visual retest with real assets.

### Lead-observed smoke, kept separate

The lead reported a 320 × 288 browser smoke covering setup/customization/room, the four drill names, and the timed receipt gate as passing. This is supporting lead evidence, not independent approval. The independent bounding-rectangle check above found Back/Review below the clipped canvas on the customization step, so the criterion remains `FAIL` pending a fixed-build retest.

### macOS native development executable

- The unbundled debug executable launched and remained running.
- Starting the executable a second time returned exit 0 in approximately 0.74 seconds while the original process remained alive. This is a useful development-build observation of the single-instance plugin, but it is not the required two-process race harness: no isolated temporary app-data directory, concurrent mutations, ownership log, final-byte comparison, or failure-mode probe was performed.
- The unbundled process could not be targeted through the available macOS accessibility app surface, so native setup, save/reload, elapsed-time resolution, recovery UI, sizing, and keyboard behavior are `NOT RUN`.

## Acceptance findings

### PRD AC-01–AC-23

| ID | Status | Finding |
|---|---|---|
| AC-01 | **FAIL** | Exact-minimum customization cannot reach visible Back/Review; handheld is absent; Room does not show the confirmed name/exact complete layer selection. |
| AC-02 | **FAIL** | Five actions and three conditions render and all ten abilities open in one dialog, but the required Pitching and Position-player entry points are not separately exposed and minimum-size workflow is broken. |
| AC-03 | **FAIL** | Four drills render from one array, but catalog records are not themselves versioned data. |
| AC-04 | **FAIL** | Domain active-slot checks exist, but Train remains enabled during an active activity; no exhaustive UI/application matrix exists. |
| AC-05 | **BLOCKED** | Source stores stable activity ID, planned outcome, and UTC endpoints and native CAS exists; no native application integration test proves commit-before-active presentation. |
| AC-06 | **BLOCKED** | TypeScript `<`/`==` test and browser closed-session result pass; `>`/backward/full startup vectors and packaged Windows/macOS relaunch are absent. |
| AC-07 | **FAIL** | Normal browser path applies once, but the frontend cannot retain/retry the same transition request after an uncertain response and the native retry floor is incorrect with surviving pinned entries. |
| AC-08 | **FAIL** | Normal browser acknowledgement/reload passes; lost acknowledgement response, same-ID retry, and native relaunch paths are unimplemented/untested. |
| AC-09 | **BLOCKED** | Browser reload and narrow Rust recovery tests pass; full active/receipt round-trip and actual Windows/macOS restart are not evidenced. |
| AC-10 | **FAIL** | Rust distinguishes several load states, but `incompatibleNewer` and I/O UI expose destructive reset; recovered load notice is discarded; packaged fault UX is untested. |
| AC-11 | **FAIL** | Source has no analytics SDK/fetch/network capability and CSP has no remote origin, but consent/deny state UI and offline denied-profile workflow do not exist. |
| AC-12 | **BLOCKED** | D-05 remains unapproved and transport must remain absent; even the required consent-state/no-op UI and opt-out state are not implemented. |
| AC-13 | **FAIL** | 320 × 288 clips the first-session flow; 639 × 575 centers at half pixels; keyboard/focus/reduced-motion and packaged actual-build screenshots are absent. |
| AC-14 | **FAIL** | macOS application bundling fails; Windows artifact is absent; neither exact artifact has actual-platform workflow evidence. |
| AC-15 | **BLOCKED** | Browser idle Eat/no-receipt/reload path passes; native commit/restart and fault behavior are not tested. |
| AC-16 | **BLOCKED** | Rest has a narrow fixed-clock domain test; Play/Rest native receipt/relaunch workflows are not run. |
| AC-17 | **BLOCKED** | Source transition preserves active activity/stats and D-10 blocks pending mutation, but idle/active native commit and restart workflow are not run. |
| AC-18 | **FAIL** | No fault-injected first-save test; lost-response retry creates a new transition/pet attempt instead of preserving one uncertain intent. |
| AC-19 | **FAIL** | Rust CAS stale-revision unit test passes, but the application does not reload and deterministically re-evaluate the original intent. |
| AC-20 | **FAIL** | Retained create retry is tested; expired-horizon application handling is absent and native floor advancement is wrong when a lower pinned entry survives eviction. |
| AC-21 | **FAIL** | Rust accepts/rejects a small fixture subset; TypeScript does not consume the canonical boundary corpus, so cross-language parity is not established. |
| AC-22 | **FAIL** | Source plugin wiring and a simple duplicate development launch exist; the required race harness and actual packaged Windows/macOS repetition do not. |
| AC-23 | **FAIL** | Rust has a pending-receipt gate test and normal web gating was observed, but UI Train is not disabled, 20/64 retention paths lack tests, and the retry-floor implementation is defective. |

### Game-system GS-AC-01–GS-AC-16

| ID | Status | Finding |
|---|---|---|
| GS-AC-01 | **BLOCKED** | Initial state has required semantic fields, but known manifest-ID enforcement and full cross-language omission/unknown cases are absent. |
| GS-AC-02 | **FAIL** | Four data records exist, but `definitionVersion` is not a record field. |
| GS-AC-03 | **FAIL** | Pure rules cover several reasons; exhaustive idle/active/read-only/pending UI matrix is absent and Train active-state presentation is wrong. |
| GS-AC-04 | **FAIL** | Core slot model is present, but Train is visibly available while active. |
| GS-AC-05 | **BLOCKED** | `<`/`==` and browser closure pass; `>`/backward/native packaged evidence is incomplete. |
| GS-AC-06 | **BLOCKED** | One clamp/receipt test passes; canonical cross-language boundary coverage is incomplete. |
| GS-AC-07 | **FAIL** | End-to-end retry/crash exactly-once protocol is incomplete. |
| GS-AC-08 | **FAIL** | Normal acknowledgement works; same-ID lost-response acknowledgement is not implemented. |
| GS-AC-09 | PASS | Source review found gameplay formulas in TypeScript; Rust validates shape/preconditions and does not calculate rewards. |
| GS-AC-10 | PASS | Numeric values are explicitly labelled prototype-only in source and UI. Product balance remains unapproved. |
| GS-AC-11 | **BLOCKED** | Browser Eat and domain Rest are partially evidenced; Play/Rest native persistence and receipts are not. |
| GS-AC-12 | **BLOCKED** | Source behavior is consistent, but required idle/active/restart execution is absent. |
| GS-AC-13 | **FAIL** | First-save, conflict, retained retry, and expired retry application recovery are not implemented as contracted. |
| GS-AC-14 | **FAIL** | TypeScript/Rust canonical D-08 corpus parity is not executed. |
| GS-AC-15 | **FAIL** | No required two-process race harness or packaged target-platform evidence. |
| GS-AC-16 | **FAIL** | Receipt/ledger boundary suite is absent and retry-floor behavior is incorrect. |

## Defects

### QA-001 — S1 Blocker — minimum 320 × 288 first-session flow is clipped

- **Owner:** Frontend & Gameplay Engineer; UX & Pixel Designer to revalidate layout.
- **Environment/build:** Browser development build from `b78c7db`, viewport 320 × 288.
- **Reproduction:** clean profile → valid name → Continue to customization.
- **Expected:** all category controls plus Back/Review fit or scroll safely inside the 320 × 288 logical canvas.
- **Actual:** `.setup-main` bottom is 312.34; Back/Review are entirely below y 288 while viewport/canvas overflow is hidden.
- **Retest:** Not run; open.

### QA-002 — S1 Blocker — uncertain native commits cannot retry with the same transition intent

- **Owner:** Frontend & Gameplay Engineer.
- **Reproduction:** lose the response after a durable create/start/resolve/Eat/Costume commit, then use the current action retry path.
- **Expected:** preserve byte-equivalent request, transition ID, base revision, and operation-specific postcondition until a terminal response.
- **Actual:** `commit()` creates a fresh transition ID on every call, invokes once, flattens non-success responses, and has no conflict/horizon postcondition handling. First-save retry also creates a new pet ID.
- **Evidence:** `src/app/store.ts` and `.omc/reviews/prototype-code-review.md`.
- **Retest:** Not run; open.

### QA-003 — S1 Blocker — retry horizon does not advance correctly around pinned entries

- **Owner:** Tauri/Rust Platform Engineer.
- **Reproduction:** fill 64 ledger entries, keep revision 1 pinned, evict revision 2 as oldest unpinned, retry the evicted operation with expected revision 1.
- **Expected:** floor advances past the evicted guarantee and native returns `retryHorizonExceeded` without mutation.
- **Actual:** floor is recomputed as the minimum retained revision, remains 1, and the expired retry is misclassified as `revisionConflict`.
- **Evidence:** `src-tauri/src/store.rs` ledger eviction/floor logic; no covering test.
- **Retest:** Not run; open.

### QA-004 — S1 Blocker — incompatible-newer and I/O recovery offer destructive reset

- **Owner:** Frontend & Gameplay Engineer; Tauri/Rust Platform Engineer for reset policy defense.
- **Reproduction:** return `incompatibleNewer` or `ioError` from `load_save`.
- **Expected:** preserve bytes; show upgrade or Retry/Exit; do not expose reset.
- **Actual:** both states set `readOnly: false`, and the shared Recovery component renders `Reset save…`; native reset accepts/quarantines an incompatible-newer primary.
- **Retest:** Not run; open.

### QA-005 — S1 Blocker — failed commit can mutate recovery files

- **Owner:** Tauri/Rust Platform Engineer.
- **Reproduction:** make temporary/backup the highest valid candidate, then issue a commit that later fails CAS, horizon, pending-receipt, or shape validation.
- **Expected:** every failed commit response leaves disk bytes unchanged.
- **Actual:** `commit()` calls recovery load with promotion enabled before those checks, so primary/backup can be rewritten before a failure response.
- **Retest:** Not run; open.

### QA-006 — S1 Release Blocker — macOS `.app` bundling fails on icon input

- **Owner:** Tauri/Rust Platform Engineer / Release owner; UX supplies conforming icon assets.
- **Reproduction:** `npx --yes pnpm@10.15.0 exec tauri build --debug --bundles app`.
- **Expected:** complete checksummable development `.app` artifact.
- **Actual:** `Failed to create app icon: No matching IconType`; sole configured PNG is nonstandard 1254 × 1254; only a partial `.app/Contents` directory remains.
- **Retest:** Not run; open.

### QA-007 — S2 Major — personalization and room omit required ownership information

- **Owner:** Frontend & Gameplay Engineer.
- **Reproduction:** inspect customization, confirmation, and first Room entry.
- **Expected:** selectable handheld slot; confirmation and Room expose the confirmed name and exact complete selected layer set.
- **Actual:** setup has no handheld control, confirmation lists only jersey, and Room has no visible pet name or complete layer summary.
- **Retest:** Not run; open.

### QA-008 — S2 Major — required versioning, action state, and analytics consent state are incomplete

- **Owner:** Frontend & Gameplay Engineer.
- **Actual:** drill records omit `definitionVersion`; Train remains enabled while an activity/result is active; no analytics consent/deny/opt-out state or UI exists. The no-network/no-SDK boundary itself passes source inspection.
- **Retest:** Not run; open.

### QA-009 — S2 Major — critical cross-language, fault, process, and E2E coverage is absent

- **Owner:** Frontend & Gameplay Engineer and Tauri/Rust Platform Engineer; QA owns `tests/e2e/**` scenarios.
- **Actual:** TypeScript does not consume canonical fixtures; Rust tests do not cover native resolve/ack/Eat shapes, 20/64 retention, expired retry, or a two-process race; canonical Playwright suite is absent.
- **Retest:** Not run; open.

### QA-010 — S2 Major — visual implementation does not consume the asset manifest and can use subpixel canvas origins

- **Owner:** Frontend & Gameplay Engineer with UX & Pixel Designer.
- **Actual:** no `src/assets/pixel/**` files exist; the pet/room use Unicode/CSS placeholders rather than manifest-resolved image assets. At 639 × 575 the canvas origin is half-pixel. Crisp real-asset scaling is therefore unproven.
- **Retest:** Not run; open.

**Later repository update:** UI/material and whole-character prototype PNGs now exist. This closes only the file-absence portion of the historical finding; it does not retroactively prove the reviewed build consumed them, and it does not supply packaged-platform screenshot evidence.

### QA-011 — S3 Tooling — lint fails after native artifacts are generated

- **Owner:** Frontend/build tooling owner.
- **Reproduction:** generate `src-tauri/target`, then run `npm run lint`.
- **Expected:** lint checks authored sources reproducibly.
- **Actual:** ESLint parses a generated binary-like `.js` asset and fails.
- **Retest:** Not run; open.

## Security, privacy, and capability boundary

- **PASS, source-only:** `src-tauri/capabilities/main.json` grants only `load_save`, `commit_transition`, `reset_save`, and core event listen. No filesystem, shell, process, opener, clipboard, or HTTP plugin permission is present.
- **PASS, source-only:** packaged CSP allows self/assets/data images, inline styles, Tauri IPC endpoints, and self scripts; it declares no remote scripts, images, or connection origin.
- **PASS, source/dependency-only:** no analytics SDK, `fetch`, XHR, WebSocket, or native HTTP capability was found. Pre-consent collection/transmission is therefore absent in this build.
- **FAIL, product behavior:** required consent/deny/opt-out state and UI are absent. D-05 transport remains correctly unimplemented, but this does not satisfy the consent-boundary acceptance flow.

## Platform and release gaps

| Platform/evidence | Status | Gap |
|---|---|---|
| macOS source/unit | PASS with defects | Rust compiles and tests pass; source review found blockers above. |
| macOS unbundled native process | Limited PASS | First process remains alive; duplicate exits. No native UI workflow or process-race mutation proof. |
| macOS packaged `.app` | **FAIL / blocker** | App icon generation fails; no valid exact-checksum artifact, install/launch, Retina/scaling, restart, recovery, or exactly-once evidence. Signing/notarization also remain absent. |
| Windows source/cross-build | **NOT RUN** | No Windows runner or build evidence. |
| Windows packaged artifact | **BLOCKED / release blocker** | No artifact, checksum, install/launch, display scaling, restart, recovery, exactly-once, or two-process evidence. |

## Conditions required to change the verdict

1. Fix and independently retest QA-001 through QA-006 on a new immutable build.
2. Add and pass canonical TypeScript/Rust boundary parity, native resolve/ack/Eat/retention/horizon tests, and the required real two-process harness.
3. Add QA-owned critical Playwright workflows, including minimum-size first session, failed first save, closed-session completion, pending all-mutation gate, acknowledgement loss, recovery, and analytics-off checks.
4. Produce checksummed installable Windows and macOS artifacts. Run the complete actual-platform setup/save/reload/activity-return/exactly-once/recovery/sizing/single-writer matrix on each artifact.
5. Re-run lint/typecheck/tests/build after native artifacts exist and obtain an independent retest verdict. No platform gap may be silently promoted from `BLOCKED` to `PASS`.
