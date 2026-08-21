# Kbogochi Pets — Independent Prototype Source Retest 2

- **Reviewed branch/commit:** `codex/first-prototype` at `800492263fe28c5f6d1da71f96b4b27725036d63`
- **Fix commits under retest:** native `81af50930c17fd8ffb793181a9fbb500d553ddf2`; frontend `705f5a51ca802127715ab1d853f2fddf3fe00827`
- **Prior failing source baseline:** `56782877c09025a8856d538780d1c88e09deed03`
- **Verifier/date/host:** fresh independent QA verifier / 2026-08-21 KST / macOS Darwin 25.5.0 arm64
- **Review mode:** source inspection, existing automated tests, verifier-only probes under `/tmp`, full build/static matrix, deterministic fixture generation, and macOS bundle construction. No production source, prior report, or commit was changed.
- **Source-prototype verdict:** **PASS**
- **Release-readiness verdict:** **NO-GO**

> **Historical evidence notice (asset delivery superseded):** This report records the exact state of commit `8004922` and is intentionally not rewritten as though later work existed. Commits `cea3e19` and `906f53e` subsequently added UI/material assets and whole-character prototype sprites. The report's statements that real pixel assets were absent are therefore no longer current repository-inventory claims. They remain valid observations for the tested build. Sprite-backed UI behavior and packaged-platform visual evidence still require a new-build verification record.

The three residual source defects from retest 1 are resolved. Retryable native commit I/O retains and retries the identical pending intent, expired Eat and Costume requests enter a mutation-blocking uncertain-recovery state without automatic replay, and native reset refuses a newer-schema save before any persistence mutation while corrupt reset still quarantines. The complete local command matrix passes.

This source PASS is deliberately narrower than release approval. Windows evidence, signing/notarization, a real two-process harness, a complete packaged-UI workflow, analytics consent, real pixel assets, and broader end-to-end coverage remain open release gaps.

## Retest identity and change boundary

`HEAD` is the documentation handoff commit `8004922`; the production changes are exactly the five files in the two preceding fixes:

- `src-tauri/src/store.rs`
- `src/app/store.ts`
- `src/app/store.test.ts`
- `src/app/App.tsx`
- `src/app/App.test.tsx`

The pre-existing untracked `.omc/project-memory.json` was present before this retest and was left untouched. Generated `dist` and `src-tauri/target` output is ignored. No repository-local probe was created.

Observed toolchain: Node `v26.0.0`, npm `11.16.0`, rustc `1.98.0`, and cargo `1.98.0`.

## Prior-residual disposition

| Retest-1 residual | Disposition | Independent evidence |
|---|---|---|
| Retryable native `commit_transition.ioError` loses the exact pending transition | **RESOLVED** | `runIntent` retains the same `PendingTransition` for `ioError { retryable: true }`; `retryPending` passes that object back to `runIntent`. The checked-in test compares the complete adapter argument tuple across attempts. A verifier-only `/tmp` test separately proves non-retryable I/O clears the pending intent. |
| Expired Eat/Costume returns to writable Room | **RESOLVED** | Both unsafe immediate kinds enter `uncertainImmediate`; pending intent is cleared, recovery remains sticky across load/resume, every mutation entry point is guarded, and the recovery UI exposes only reload-status and exit. Checked-in Eat, Costume, and UI tests plus a verifier-only all-entry-point probe pass with no replay. |
| Native `reset_save` accepts `incompatibleNewer` | **RESOLVED** | `reset` returns non-retryable `reset.incompatible-newer` immediately after read-only candidate classification and before `quarantine_and_clear`. The Rust regression test compares primary, temporary, backup, and quarantine bytes before/after. The corrupt-reset regression still moves the original corrupt bytes to quarantine. |

## Required behavior evidence

### 1. Retryable native commit I/O retains one exact intent

`src/app/store.ts:88-101` installs the complete intent as `pendingTransition`, calls the adapter with its original kind, base revision, structural precondition, proposed game, and transition ID, and leaves that intent intact for transport failure or retryable native I/O. `src/app/store.ts:129-130` retries the stored object rather than rebuilding it from later UI input.

`src/app/store.test.ts:41-56` returns a canonical `{ tag: "ioError", retryable: true }`, invokes the next action with a deliberately different draft, and proves the second adapter call is deeply equal to the first across every request field. It also proves the retry reaches committed success and clears the pending intent.

Terminal and non-retryable disposition is bounded correctly:

- committed/already-committed clears the pending intent at `src/app/store.ts:102-104`;
- retry-horizon handling clears it before adopting authoritative state at `src/app/store.ts:106-112`;
- revision conflict clears the stale proposal before contract-required re-evaluation at `src/app/store.ts:114-120`;
- non-retryable I/O and all other terminal failures clear it at `src/app/store.ts:122-127`.

The verifier-only test `/tmp/kbogochi-retest-2.store.test.ts` directly returned non-retryable native I/O and observed `save-read-only`, one commit attempt, `pendingTransition: null`, and the typed message ID. This probe was outside the repository.

### 2. Expired Eat and Costume enter sticky uncertain recovery

Eat and appearance updates are classified with an `unsafeImmediate` postcondition at `src/app/store.ts:49-54`. When Rust returns `retryHorizonExceeded`, `src/app/store.ts:106-112` cannot claim structural success for either action. It clears the retryable intent and enters `view: "recovery"` with explicit `uncertainImmediate` action identity and the authoritative snapshot.

Automatic replay is impossible through the reviewed flow:

- `pendingTransition` is cleared on entry to uncertainty;
- `bootstrap` routes a sticky uncertain session to `refreshRecovery` rather than normal room bootstrap;
- `refreshRecovery` calls only `adapter.load`, never `commit` or `reset`, and preserves `uncertainImmediate` even when a ready/recovered snapshot is returned;
- the UI renders only **Reload save status** and **Exit**, and removes the Room mutation controls.

All store mutation entry points—create pet, start, resolve, Eat, acknowledge, and appearance update—check the uncertain mutation gate before retry or domain work. Reset separately accepts only explicit corrupt recovery. The checked-in Eat test proves one commit, recovery entry, unchanged authoritative game, and blocked Eat/Start. The Costume test proves one commit, blocked appearance mutation, two read-only refresh/bootstrap loads, sticky recovery, and no replay. The React test proves Train, Eat, Play, Rest, and Costume are absent while reload-status and exit remain enabled.

The verifier-only `/tmp` probe additionally called every store mutation plus reset after an Eat horizon result. It observed no further commit, no reset, two allowed loads, and persistent `uncertainImmediate` recovery.

### 3. Newer-schema reset refusal preserves every sibling byte

`src-tauri/src/store.rs:296-325` validates the reset request and calls `load_current(false)`. `false` keeps candidate selection read-only. Any `CurrentSave::IncompatibleNewer` returns `ioError { retryable: false, messageId: "reset.incompatible-newer" }` before revision checking or `quarantine_and_clear`.

The regression at `src-tauri/src/store.rs:1605-1635` writes the canonical newer-schema bytes plus distinct temporary and backup sentinels. Its `disk_bytes` helper includes primary, temporary, backup, and quarantine. The response and full before/after map are equal, proving byte-for-byte preservation including continued absence of quarantine.

The companion regression at `src-tauri/src/store.rs:1637-1656` writes a corrupt primary, receives `reset`, confirms the primary is absent, and confirms quarantine contains the exact original corrupt bytes. This preserves the intended destructive recovery path only for explicitly corrupt data.

## Commands and results

| Command | Result | Evidence |
|---|---|---|
| `npm run typecheck` | **PASS** | Exit 0; no TypeScript diagnostics. |
| `npm run lint` | **PASS** | Exit 0 before native build; repeated after bundle generation with exit 0. |
| `npm run test:run` | **PASS** | 4 files, 16/16 tests. Store 7, App 4, domain 3, adapter 2. |
| `npm run build` | **PASS** | 129 modules transformed; production Vite bundle completed. |
| `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check` | **PASS** | Exit 0. |
| `cargo check --manifest-path src-tauri/Cargo.toml --all-targets` | **PASS** | Exit 0. |
| `cargo test --manifest-path src-tauri/Cargo.toml` | **PASS** | 18 unit tests plus 2 fixture integration tests; 20/20 passed. |
| `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` | **PASS** | Exit 0; no warnings. |
| `node docs/contracts/tools/generate-boundary-fixtures.mjs /tmp/kbogochi-retest-2-a.Np7OFq` | **PASS** | Manifest reports 40 generated cases. |
| `node docs/contracts/tools/generate-boundary-fixtures.mjs /tmp/kbogochi-retest-2-b.gX5xrQ` | **PASS** | Second manifest reports 40 generated cases. All 40 non-manifest files have identical SHA-256 hashes. The only manifest difference is its truthful `outputRoot`. |
| `./node_modules/.bin/vitest run --root /tmp --config /tmp/kbogochi-retest-2.vitest.config.ts` | **PASS** | 2/2 verifier-only tests outside the repository: non-retryable pending clear and every-mutation uncertainty gate. |
| `./node_modules/.bin/tauri build --debug --bundles app` | **PASS** | Built `src-tauri/target/debug/bundle/macos/Kbogochi Pets (Development).app`; its main executable is arm64 Mach-O and executable. |
| `git diff --check` | **PASS** | Exit 0 before report creation. |
| `git status --short` | **PASS with declared pre-existing state** | Only `?? .omc/project-memory.json` before report creation; it was not touched. |

## Capability, CSP, and network review

No capability, CSP, dependency, or network-facing configuration changed between the prior failing source baseline and this candidate.

- `src-tauri/capabilities/main.json` remains limited to `load_save`, `commit_transition`, `reset_save`, and native event listen for the main window.
- `src-tauri/tauri.conf.json` retains the same restrictive CSP: self-hosted code/assets plus Tauri IPC; no remote origin was added.
- The fix range does not change `package.json`, `src-tauri/Cargo.toml`, capabilities, permissions, or Tauri configuration.
- Targeted authored-source search found no fetch, XHR, WebSocket, EventSource, opener, clipboard, shell, or new network implementation. The configured localhost development URL and Tauri IPC URL are unchanged.

**Result: PASS — no capabilities, CSP, or network widening.**

## Regression and new-finding review

No new source blocker was found in the fix scope. The full frontend and Rust suites pass, the deterministic corpus still generates 40 cases, lint remains clean after native artifacts exist, and the macOS application bundle still builds.

The checked-in frontend suite does not separately enumerate every terminal response or every mutation method under `uncertainImmediate`; this retest covered those exact branches with a verifier-owned test under `/tmp`. That is a test-maintenance opportunity, not a source failure, because the direct evidence passed and the production guards are uniform and explicit.

## Remaining release gaps

These are **not** source PASS claims and remain open:

- **Windows:** no Windows build, installer, launch, persistence, or critical-workflow evidence.
- **Signing/notarization:** the macOS development bundle is unsigned/unnotarized; hardened-runtime and distribution evidence are absent.
- **Two-process harness:** no executable two-process same-save ownership/race proof; source single-instance wiring is not G2/G7 evidence.
- **Packaged UI workflow:** bundling passed, but no complete installed/packaged first-session, mutation, close/relaunch, recovery, and persistence walkthrough was performed.
- **Analytics consent:** no complete consent/deny/opt-out UI and persistence verification; absence of network widening does not satisfy the consent feature gate.
- **Real pixel assets:** the prototype still relies on placeholder/emoji/CSS presentation rather than the complete approved pixel-asset set.
- **Broader E2E:** no comprehensive automated end-to-end suite covers setup, all care/drill flows, crash/relaunch, recovery, scaling, and accessibility across target platforms.

## Verdicts

### Source prototype: PASS

The three fix-loop-2 residuals are independently resolved at `800492263fe28c5f6d1da71f96b4b27725036d63`, with direct source evidence, focused tests, full local validation, deterministic fixture generation, and successful macOS application bundling. No source regression or security-scope widening was found.

### Release readiness: NO-GO

Do not represent this candidate as release-ready. Windows actual-platform evidence, signed/notarized distribution, the two-process harness, full packaged-app workflow evidence, analytics consent, real pixel assets, and broader E2E remain required before a release GO can be considered.

The “real pixel assets” statements in this historical verdict are retained for the tested commit. See the notice at the top of this report for the later asset-delivery boundary.
