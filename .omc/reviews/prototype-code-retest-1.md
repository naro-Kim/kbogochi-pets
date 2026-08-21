# Kbogochi Pets — Independent Prototype Code Retest 1

- **Reviewed branch/commit:** `codex/first-prototype` at `5678287` (`2195dfb` frontend fix, `731af61` native/contract fix)
- **Review mode:** fresh independent source review and command reproduction; no production code was changed
- **Source-review verdict:** **FAIL**

Most prior blockers are corrected and the full local command matrix passes, including macOS `.app` bundling. The source verdict remains FAIL because the frontend still discards a retryable native `commit_transition.ioError` intent instead of preserving the exact same transition ID, expired Eat/Costume retries do not enter the required explicit uncertain-recovery state, and the native reset command still accepts an `incompatibleNewer` save despite the preserve-untouched contract.

Windows execution, signing/notarization, and a real two-process mutation harness remain platform/release gaps. They are reported separately and are not used as source-correctness failures.

## Prior-finding retest

| Prior finding | Status | Retest conclusion |
|---|---|---|
| Stable transition intent and terminal response mapping | **PARTIAL** | Stable transport-loss retry, conflict re-evaluation, and structural horizon checks exist, but retryable native commit I/O and several terminal variants are mapped incorrectly. |
| Retry floor with pinned eviction | **RESOLVED** | The floor advances from eviction history while an older pinned entry survives; the focused test proves the formerly failing case and disk no-mutation result. |
| Destructive recovery UI | **PARTIAL** | The React UI exposes reset only for `corrupt`, but native `reset_save` still accepts and quarantines an `incompatibleNewer` primary. |
| Normative Rust validation | **RESOLVED** | Current manifest/catalog IDs, definition kind/version/presentation, and prototype `0..100` persistence bounds are enforced with focused tests. |
| Failure-side recovery mutation | **RESOLVED** | Commit candidate selection is read-only until all logical rejection checks pass; focused tests compare all primary/temp/backup/quarantine bytes for conflict, horizon, pending-receipt, and shape failures. |
| Invoke rejection / `busy` cleanup | **RESOLVED** | Invoke rejection becomes a typed transport error, the intent remains retained, and `busy` clears in `finally`; the focused test exercises a rejecting adapter. |
| Bundle icons | **RESOLVED** | Standard PNG, ICNS, and ICO inputs are configured; the macOS development `.app` bundle completed successfully. |
| Lint reproducibility | **RESOLVED** | `src-tauri/target` is ignored and lint passed again after Cargo and Tauri bundle artifacts existed. |
| StrictMode listener cleanup | **RESOLVED** | Late listener registration observes cancellation and immediately unregisters; the focused deferred-promise test proves this race. |

## Blocking residuals

### P1 — Retryable native commit I/O discards the exact pending transition

- **Status against prior finding:** **PARTIAL / blocking**
- **Contract:** `docs/product/frontend-domain-contract.md:475` requires a retryable `commit_transition.ioError` to preserve current state and retry only the byte-equivalent request with the same transition ID.
- **Implementation evidence:** `src/platform/adapter.ts:7-16` includes native `ioError` as a distinct commit result. `src/app/store.ts:86-99` retains the intent only for `transportError`. All remaining variants reach `src/app/store.ts:117-122`, where `pendingTransition` is cleared. `src/app/store.ts:63-66` then collapses native `ioError` to `save-read-only` without consulting `retryable`.
- **Impact:** after a retryable native write I/O response, the next player attempt creates a new transition ID. This breaks the same-ID lost/uncertain-response protocol precisely where the native adapter says retry may be safe.
- **Test assessment:** `src/app/store.test.ts:33-39` proves thrown-adapter/transport rejection cleanup, but no test returns `{ tag: "ioError", retryable: true }`. The new tests therefore do not prove the canonical native-I/O branch.

### P1 — Expired Eat/Costume retry does not enter explicit uncertain recovery

- **Status against prior finding:** **PARTIAL / blocking**
- **Contract:** `docs/product/frontend-domain-contract.md:519-521` and `docs/contracts/README.md:106` require expired Eat/Costume work to enter explicit uncertain recovery and never auto-replay.
- **Implementation evidence:** Eat and Costume receive `unsafeImmediate` at `src/app/store.ts:47-60`. The horizon handler at `src/app/store.ts:104-107` correctly does not replay, but it clears `pendingTransition`, stays in Room, and stores only a message string. Room mutation disablement at `src/app/App.tsx:59-64` depends only on receipt/activity/busy, not the uncertain error, so all five mutation controls are immediately usable again.
- **Impact:** at-most-once automatic replay is preserved, but the application does not provide the required explicit recovery state or guard a user from treating an uncertain mutation as an ordinary failed action.
- **Test assessment:** `src/app/store.test.ts:58-70` proves only one commit call and no automatic replay. Its assertion that `pendingTransition` is null codifies the missing recovery state rather than proving the full contract. No Costume horizon vector exists.

### P1 — Native reset can rewrite an incompatible-newer save

- **Status against prior finding:** **PARTIAL / blocking**
- **Contract:** `docs/product/PRD.md:145-151` and `docs/architecture/native-boundary.md:110-118` require `incompatibleNewer` bytes to remain untouched and writes to be blocked.
- **Frontend evidence:** `src/app/App.tsx:66` renders reset only for `corrupt`, and `src/app/store.ts:176-184` refuses a store-level reset unless recovery is `corrupt`. `src/app/App.test.tsx:40-49` proves the UI distinction.
- **Native evidence:** `src-tauri/src/store.rs:308-322` maps `CurrentSave::IncompatibleNewer` to the primary as the preferred reset source, then `src-tauri/src/store.rs:330-339` calls `quarantine_and_clear` and returns `reset`. The main capability still allows `reset_save` at `src-tauri/capabilities/main.json:6-10`.
- **Impact:** the normal UI no longer offers the destructive action, but the purpose-built native boundary itself does not uphold preserve-untouched semantics against a defective or compromised webview. This is a residual trust-boundary issue, not a newly added capability permission.
- **Test assessment:** no Rust test invokes reset against `newer-save.json`; the React test cannot prove native refusal because native refusal does not exist.

## Resolved evidence

### Retry floor with pinned eviction — RESOLVED

`src-tauri/src/store.rs:235-269` recomputes pinning, evicts the oldest unpinned entry, and advances `ledger_floor_revision` from the maximum evicted revision rather than the minimum retained revision. `src-tauri/src/store.rs:885-907` returns that eviction history. The fixed regression test at `src-tauri/src/store.rs:1385-1474` retains pinned revision 1, evicts revision 2, records floor 2, returns `retryHorizonExceeded` for the evicted transition's expected revision 1, and compares all recovery-file bytes before/after.

### Normative Rust validation — RESOLVED

Current-schema appearance allowlists and activity metadata are data-only tables at `src-tauri/src/validation.rs:30-96`. Pet appearance membership and every condition/ability bound are checked at `src-tauri/src/validation.rs:239-266`; definition ID/kind/version/presentation are checked at `src-tauri/src/validation.rs:294-333`; stable IDs, known IDs, costume slots, and the prototype bounds are enforced at `src-tauri/src/validation.rs:381-435`. Focused negative tests cover unknown appearance/slot IDs, `-1/101`, wrong definition version/kind, and unknown definition/presentation at `src-tauri/src/validation.rs:537-647`.

The allowlists match the current asset manifest (`docs/design/asset-manifest.json:35-47`) and frontend catalog (`src/domain/catalog.ts:13-21`). Rust does not switch on IDs to calculate rewards.

### Logical failure-side recovery mutation — RESOLVED

`src-tauri/src/store.rs:150-161` selects current/temp/backup candidates through `load_current(false)`, so selection does not promote a recovery file. Only a successful commit reaches serialization and the single atomic replacement at `src-tauri/src/store.rs:271-293`. `src-tauri/src/store.rs:1300-1383` exercises both temporary and backup as the authoritative recovery candidate and verifies identical primary/temp/backup/quarantine bytes for revision conflict, retry horizon, pending receipt, and transition-shape failure.

This is strong evidence for the original logical-rejection defect. Power-loss and filesystem-error injection inside the platform replacement sequence remain an integration/platform evidence gap, not a reopened instance of the prior pre-validation promotion bug.

### Invoke rejection and `busy` cleanup — RESOLVED

`src/platform/adapter.ts:59-69` normalizes load/commit/reset invocation rejection. `src/app/store.ts:86-99` also defends against a rejecting adapter and clears `busy` in `finally` while leaving the transport-uncertain intent in place. `src/app/store.test.ts:33-39` proves `busy: false` and retained `createPet` intent after a rejected promise.

### Bundle icons — RESOLVED

`src-tauri/tauri.conf.json:31-39` configures generated PNG, ICNS, and ICO inputs. Source inspection reports 32×32, 128×128, 256×256 PNGs, a 1024×1024 source, valid ICNS, and multi-size ICO files. `./node_modules/.bin/tauri build --debug --bundles app` completed and produced `src-tauri/target/debug/bundle/macos/Kbogochi Pets (Development).app`.

### Lint reproducibility — RESOLVED

`eslint.config.js:7-12` ignores `src-tauri/target` and scopes authored TypeScript/TSX files. `npm run lint` passed both before and after the native test/build/bundle sequence.

### StrictMode listener cleanup — RESOLVED

`src/platform/adapter.ts:45-53` tracks whether cleanup occurred before the asynchronous listener resolves and immediately calls a late unlistener. `src/platform/adapter.test.ts:9-17` uses a deferred listener promise, calls cleanup first, resolves later, and verifies exactly one unlisten call.

## Test adequacy and new-review observations

- The 13 frontend tests materially improve coverage: exact retained create retry, rejecting adapter cleanup, conflict re-evaluation, no automatic Eat replay after horizon, positive Start postcondition, active mutation gating, corrupt-versus-newer UI, and the listener race are directly exercised (`src/app/store.test.ts:13-79`, `src/app/App.test.tsx:31-49`, `src/platform/adapter.test.ts:9-17`).
- They do **not** cover native `ioError`, fatal I/O, capacity resources, invalid payload, writer modes during commit, every enumerated precondition reason, expired Resolve/Acknowledge/Costume, or mismatched horizon postconditions. `src/app/store.ts:63-66` maps only two precondition reasons explicitly despite the exhaustive mapping required at `docs/product/frontend-domain-contract.md:481-500`.
- The Rust suite directly proves the pinned-floor and logical no-mutation regressions, current allowlists/versions/bounds, receipt retention, and focused transition shapes. It still does not consume IPC fixtures or run the generated 40-case corpus through both TypeScript and Rust; `src-tauri/tests/contract_fixtures.rs:13-38` iterates only checked-in save fixtures. Canonical cross-language parity therefore remains incomplete.
- No new filesystem, shell, process, HTTP, opener, clipboard, or remote-origin capability was introduced. `src-tauri/capabilities/main.json:6-10` remains limited to the three save commands and event listen; `src-tauri/tauri.conf.json:26-29` retains a restrictive CSP. The residual reset issue is behavior inside an already-approved command, not permission widening.

## Commands reproduced

| Command | Result | Evidence |
|---|---|---|
| `npm run lint` | PASS | Exit 0 before native verification. |
| `npm run typecheck` | PASS | Exit 0; no diagnostics. |
| `npm run test:run` | PASS | 4 files, 13/13 tests. |
| `npm run build` | PASS | 129 modules transformed; production web bundle completed. |
| `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check` | PASS | Exit 0. |
| `cargo check --manifest-path src-tauri/Cargo.toml --all-targets` | PASS | Exit 0. |
| `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` | PASS | Exit 0; no warnings. |
| `cargo test --manifest-path src-tauri/Cargo.toml` | PASS | 16 unit + 2 fixture integration tests; 18/18 passed. |
| `node docs/contracts/tools/generate-boundary-fixtures.mjs /tmp/kbogochi-contract-retest.z9wTPp` | PASS | Deterministically generated 40 cases. Generation alone does not prove both-language consumption. |
| `./node_modules/.bin/tauri build --debug --bundles app` | PASS | macOS development `.app` bundle produced. |
| `npm run lint` after Cargo/Tauri artifacts | PASS | Confirms generated native artifacts no longer make lint order-dependent. |

## Platform and release gaps (not source-verdict failures)

- A macOS unsigned development `.app` now bundles, but no complete packaged workflow, checksum record, signing identity, hardened-runtime, notarization, or install/relaunch evidence was produced in this source review.
- Windows build/runtime/package evidence remains unavailable and was not inferred from macOS.
- The required real two-process mutation/race harness remains absent; source-level single-instance wiring is not equivalent to G2/G7 proof.
- These gaps must remain explicit for release/actual-platform claims, but they are not the reason for this source-review FAIL.

## Verdict

**FAIL — return to fix loop 2.** The retry floor, validation, logical recovery selection, invoke-rejection cleanup, bundle icons, lint, and StrictMode defects are resolved. Source approval remains blocked by canonical terminal-response handling for native commit I/O and expired immediate mutations, plus native refusal to reset an incompatible-newer save.
