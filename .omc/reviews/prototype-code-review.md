# Kbogochi Pets — Independent Prototype Code Review

- **Reviewed branch/commit:** `codex/first-prototype` at `b78c7db`
- **Review scope:** product/architecture handoffs, PRD and game-system requirements, canonical save/IPC contracts and fixtures, `src/**`, and `src-tauri/**`
- **Review mode:** independent, read-only production review; this file is the only authored artifact
- **Verdict:** **FAIL**

The implementation has a sound narrow Tauri command surface, serialized native operations, revision CAS, retained-request digests, atomic sibling-file replacement, typed load outcomes, restrictive capabilities/CSP, and no network/analytics implementation. Those strengths are not sufficient for a prototype PASS because the required lost-response protocol is absent in the frontend, the retry floor can misclassify evicted transitions, unsafe recovery states expose reset, and native runtime validation omits normative current-schema constraints.

## Blocking findings

### P1 — Frontend does not preserve or recover a transition intent across lost responses, conflicts, or retry-horizon expiry

- **Classification:** implementation blocker; exactly-once/idempotency and frontend-native error mapping
- **Owner:** Frontend & Gameplay Engineer
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:13`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:24`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:26`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:27`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:28`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:30`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/platform/adapter.ts:55`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/PRD.md:205`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/PRD.md:206`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/PRD.md:207`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/architecture/technical-architecture.md:207`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/architecture/technical-architecture.md:214`
- **Evidence/reasoning:** `commit()` creates a fresh ID inside every action attempt and invokes native exactly once. It does not retain the logical request/ID while the outcome is uncertain, retry the same ID after a transport failure, reload and deterministically re-evaluate a `revisionConflict`, or run the operation-specific postcondition required for `retryHorizonExceeded`. Every non-success with a snapshot is flattened to `save-read-only`, even though several tags require distinct recovery behavior. A first-save response lost after native durability is especially damaging: Retry generates a new pet and transition ID at expected revision 0; native returns the committed snapshot as a conflict, but the store remains on Setup and the next attempt targets a state in which the pet already exists. This fails FR-SAV-08/09/10 and GS-AC-13 and leaves exactly-once behavior incomplete at the application boundary.
- **Required direction:** introduce an application-level pending transition object containing one stable ID, base revision, kind, precondition, proposal, and operation-specific durable postcondition; keep it until a terminal native result is interpreted. Map each response tag explicitly and never auto-replay uncertain Eat or Costume work after the retry horizon.

### P1 — The ledger retry floor does not advance when an older pinned record survives eviction

- **Classification:** implementation blocker; D-10 bounded idempotency
- **Owner:** Tauri/Rust Platform Engineer
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:176`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:231`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:239`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:259`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:879`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/architecture/technical-architecture.md:336`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/game-system-spec.md:425`
- **Evidence/reasoning:** after eviction, `ledger_floor_revision` is recomputed as the minimum revision still retained. If revision 1 remains pinned and revision 2 is the oldest unpinned record evicted, the floor remains 1. A lost retry for the evicted revision-2 transition carries expected revision 1; `expected_revision < ledger_floor_revision` is false, so native returns `revisionConflict` instead of the required terminal `retryHorizonExceeded`. The persisted marker therefore does not represent the guaranteed retry horizon and does not monotonically advance on every eviction as D-10 requires.
- **Required direction:** advance the floor from eviction history, not merely the minimum surviving entry, and add a fixed test where an older pinned entry survives while a newer unpinned entry is evicted.

### P1 — `incompatibleNewer` and I/O recovery states expose a destructive reset path

- **Classification:** implementation blocker; validation/recovery and data preservation
- **Owner:** Frontend & Gameplay Engineer
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:35`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/App.tsx:65`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/platform/adapter.ts:4`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/PRD.md:145`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/PRD.md:149`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/PRD.md:150`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/PRD.md:151`
- **Evidence/reasoning:** bootstrap sets `readOnly` only when a response includes `mode: "readOnly"`. `incompatibleNewer` and `ioError` have no mode, so both become `readOnly: false`; `Recovery` then renders “Reset save…” for them. That lets the current app quarantine/reset bytes created by a newer app, contradicting the required preserve-untouched/upgrade path, and offers reset for an I/O failure where the required actions are Retry/Exit. The same component labels a read-only ownership failure “Save recovered” although no mutable snapshot was established.
- **Required direction:** model recovery states as a discriminated UI state, allow confirmed reset only for the explicitly resettable corrupt flow, and give incompatible-newer, I/O, and writer-ownership failures distinct non-mutating actions/copy.

### P1 — Native current-schema validation omits normative manifest/catalog, version, and stat bounds

- **Classification:** implementation blocker; untrusted-webview contract validation
- **Owner:** Tauri/Rust Platform Engineer, with the Product/Frontend owner supplying the approved prototype balance/catalog inputs
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/validation.rs:172`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/validation.rs:175`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/validation.rs:191`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/validation.rs:206`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/validation.rs:235`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/validation.rs:238`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/contracts/save/schema-v1.json:34`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/contracts/save/schema-v1.json:36`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/game-system-spec.md:415`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/game-system-spec.md:420`
- **Evidence/reasoning:** Rust checks asset/catalog identifiers only against the generic safe-ID regex, checks conditions/abilities only against JavaScript's safe-integer range, and accepts any positive `definitionVersion`. It does not prove that appearance IDs exist in `docs/design/asset-manifest.json`, that activity/definition/presentation IDs and versions belong to the applicable catalog, or that persisted stats fit the active D-01 prototype table. A compromised or defective webview can therefore persist syntactically valid but unknown assets/definitions and values far outside the visible 0..100 prototype rules. These are expressly normative runtime constraints because JSON Schema cannot enforce them.
- **Required direction:** validate against versioned manifest/catalog allowlists and one recorded balance-bounds source without reimplementing reward formulas in Rust.

### P1 — A failed `commit_transition` can still rewrite recovery files

- **Classification:** implementation blocker; failure atomicity/recovery
- **Owner:** Tauri/Rust Platform Engineer
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:150`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:176`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:184`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:192`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:387`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/store.rs:390`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/contracts/ipc/commands-v1.json:17`
- **Evidence/reasoning:** commit loads with `load_current(true)`. When temporary or backup is the selected candidate, that call promotes and rewrites primary/backup before ledger, horizon, CAS, pending-receipt, and operation-shape checks. The same command can then return `retryHorizonExceeded`, `revisionConflict`, or `preconditionFailed` even though disk bytes were changed. This violates the IPC runtime rule that every failure variant performs no mutation and hides a recovery replacement inside a response that does not disclose recovery.
- **Required direction:** separate read-only candidate selection from explicit recovery promotion, or define and contract a response that discloses a completed recovery before accepting/rejecting the gameplay transition.

### P1 — Native invoke rejection leaves the UI operation unresolved and `busy` stuck

- **Classification:** implementation blocker; frontend-native error mapping/lifecycle
- **Owner:** Frontend & Gameplay Engineer
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:24`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:26`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:35`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:42`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/platform/adapter.ts:54`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/platform/adapter.ts:56`
- **Evidence/reasoning:** all actions await adapter promises without `try/catch/finally`. Tauri transport rejection, serialization failure, or listener-triggered load rejection becomes an unhandled promise; the common commit path never executes `set({ busy: false })`. Setup/result controls can remain permanently disabled, and no typed retryable/fatal recovery state is produced. This is separate from a native `ioError` response because `invoke` itself can reject.
- **Required direction:** normalize transport exceptions into typed adapter failures and clear lifecycle flags in `finally`, while retaining any uncertain transition intent for same-ID recovery.

## Release and platform gaps

### P1 — macOS `.app` bundling fails because the configured source icon has no supported bundle icon size

- **Classification:** release blocker/platform gap; does not invalidate core persistence logic
- **Owner:** Tauri/Rust Platform Engineer or Release owner
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/tauri.conf.json:31`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/tauri.conf.json:33`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/icons/icon.png`
- **Evidence/reasoning:** the verifier's `npx --yes pnpm@10.15.0 exec tauri build --debug --bundles app` reaches compilation and then fails with `Failed to create app icon: No matching IconType`. Inspection shows the sole configured icon is an RGBA PNG at 1254×1254. The installed Tauri CLI's `tauri icon` command expects a square PNG/SVG source and generates the platform-specific set; the repository instead points bundle generation directly at a nonstandard size. No macOS application artifact is produced.
- **Required direction:** provide an appropriate source (normally 1024×1024) and generate/check in Tauri's full icon set (`.icns`, `.ico`, and standard PNG sizes), then update `bundle.icon` to the generated inputs and rerun the app bundle.

### P1 — D-09 has source-level single-instance wiring but no required two-process proof or ownership-failure exercise

- **Classification:** platform verification gap; blocks G2/G7, not a source-only claim that the plugin is wrong
- **Owner:** Tauri/Rust Platform Engineer for the harness; QA & Release Verifier for target-platform repetition
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/lib.rs:18`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/lib.rs:20`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/lib.rs:139`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/src/lib.rs:144`
  - `/Users/ahhyunkim/Documents/Kbogochi/.omc/decisions/D-09-single-writer.md:18`
  - `/Users/ahhyunkim/Documents/Kbogochi/.omc/decisions/D-09-single-writer.md:22`
- **Evidence/reasoning:** plugin registration occurs before managed state and commands, forwarded args/cwd are ignored, and one process mutex serializes operations. However `writer_available` is always constructed as true, no test exercises an ambiguous/failed ownership state, and there is no native two-process harness under the reviewed tree. Therefore “exactly one writer” is not established at G2, and Windows/macOS packaged repetition remains absent at G7.
- **Required direction:** add the specified process-race harness with isolated identity/app-data inputs and capture the required writer/exit/revision/final-byte evidence; repeat against checksummed packaged artifacts on each target OS.

### P2 — Repository lint is not reproducible after Rust/Tauri artifacts exist

- **Classification:** tooling/CI gap
- **Owner:** Build/Frontend tooling owner
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/eslint.config.js:7`
  - `/Users/ahhyunkim/Documents/Kbogochi/eslint.config.js:8`
  - `/Users/ahhyunkim/Documents/Kbogochi/package.json:9`
- **Evidence/reasoning:** `npm run lint` scans the whole repository while ESLint ignores only `dist` and `node_modules`. After Cargo/Tauri has populated `src-tauri/target`, lint parses a generated codegen `.js` asset and fails with `Parsing error: Unexpected character '�'`. The handoff's lint PASS is therefore order-dependent and cannot be reproduced after the native test/build step.
- **Required direction:** scope lint inputs to authored frontend/config files or ignore `src-tauri/target` and other generated roots explicitly.

## Additional correctness and maintainability findings

### P2 — TypeScript does not consume the canonical contract corpus, and high-risk persistence paths lack tests

- **Classification:** verification blocker supporting the FAIL verdict
- **Owner:** Frontend & Gameplay Engineer plus Tauri/Rust Platform Engineer; QA owns workflow evidence
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src/domain/game.test.ts:1`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/platform/adapter.test.ts:1`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/App.test.tsx:1`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/tests/contract_fixtures.rs:11`
  - `/Users/ahhyunkim/Documents/Kbogochi/src-tauri/tests/contract_fixtures.rs:25`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/contracts/README.md:47`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/architecture/technical-architecture.md:440`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/architecture/technical-architecture.md:445`
- **Evidence/reasoning:** frontend tests total five and never load `docs/contracts/**`; Rust's fixture test iterates only the small checked-in save valid/invalid directories, not IPC fixtures or the generated D-08/D-10 boundary manifest. There are no tests for frontend conflict/lost-response/horizon handling, native resolve/acknowledge/immediate-care shape checks, receipt eviction, pinned-ledger eviction/floor behavior, ledger capacity, reset/quarantine crash points, command-level request bounds, or a real two-process writer race. `tests/e2e/**` is absent. Passing 12 Rust tests and five frontend tests does not establish GS-AC-07/13/14/15/16.
- **Required direction:** add cross-language corpus consumption and focused state-machine/fault tests before repeating independent verification.

### P2 — Native resume listener cleanup races under React Strict Mode

- **Classification:** React lifecycle risk
- **Owner:** Frontend & Gameplay Engineer
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src/platform/adapter.ts:44`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/platform/adapter.ts:47`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/platform/adapter.ts:48`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/App.tsx:66`
  - `/Users/ahhyunkim/Documents/Kbogochi/src/main.tsx:10`
- **Evidence/reasoning:** cleanup can execute before the asynchronous `listen()` promise resolves, in which case `unlisten` is still undefined and the eventually registered listener leaks. React Strict Mode intentionally mounts/effect-cleans/re-mounts in development, making duplicate `native-resume` listeners likely. Duplicate loads/resolutions are partly protected by native CAS, but they produce avoidable concurrent commands and expose the already-incomplete transition retry/error mapping.
- **Required direction:** track cancellation while awaiting registration and immediately unlisten if cleanup already occurred; add a Strict Mode lifecycle test.

### P2 — Recovery success is not disclosed to the player

- **Classification:** product/recovery behavior gap
- **Owner:** Frontend & Gameplay Engineer
- **References:**
  - `/Users/ahhyunkim/Documents/Kbogochi/src/app/store.ts:35`
  - `/Users/ahhyunkim/Documents/Kbogochi/docs/product/PRD.md:148`
- **Evidence/reasoning:** `ready` and `recovered` are handled identically and the recovery `messageId/source` is discarded, so a promoted temporary/backup save enters Room without the required non-blocking recovery notice.

## Checks and evidence

| Check | Result | Notes |
|---|---|---|
| `npm run typecheck` | PASS | No TypeScript diagnostics. |
| `npm run test:run` | PASS | 3 files, 5 tests. |
| `npm run build` | PASS | Vite production web assets built. |
| `npm run lint` | **FAIL** | Generated `src-tauri/target/.../tauri-codegen-assets/*.js` parsing error after native artifacts exist. |
| `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check` | PASS | No formatting diff. |
| `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` | PASS | No warnings. |
| `cargo test --manifest-path src-tauri/Cargo.toml` | PASS | 12 total tests (10 unit + 2 fixture integration). |
| `tauri build --debug --bundles app` | **FAIL** | Verifier-provided reproduction: macOS app icon generation, `No matching IconType`; configured PNG is 1254×1254. |

## Boundary assessment

- **Capabilities/CSP:** PASS by source inspection. The main capability grants only the three reviewed commands plus event listen; no filesystem, shell, process, opener, clipboard, or HTTP plugin permission is present. CSP contains no remote script/image/connect origin. Inline style is required by current React scaling/meters and is limited to `style-src`.
- **Offline/no-network:** PASS by source/dependency inspection. No fetch/WebSocket/analytics SDK or native HTTP capability is present; browser-development persistence is local-only.
- **Native operation serialization/CAS/basic retained retry:** PASS for the covered paths. One native mutex serializes load/commit/reset, CAS rejects a stale different transition, and a retained identical request digest returns `alreadyCommitted` in the Rust test.
- **Recovery/atomic replacement:** PARTIAL. Highest-revision candidate selection, size-before-read allocation, backup promotion, file flush, and Unix directory sync are implemented and covered narrowly; failure-side promotion semantics and actual Windows/macOS replacement/interruption behavior remain unresolved.
- **Exactly-once end to end:** FAIL. Native retained-entry idempotency exists, but the frontend cannot issue the required same-ID retry or interpret expired/conflict recovery, and the floor is incorrect with older pinned entries.

## Final verdict

**FAIL — do not mark the first prototype or G2/G5 verification complete.**

The minimum fix loop is: (1) implement stable transition-intent/recovery handling and typed recovery UI, (2) correct and test the monotonic retry horizon with pinned eviction, (3) close native runtime-constraint gaps and failure-side recovery mutation, (4) add the cross-language/high-risk test corpus, and (5) repair icon generation plus execute the two-process/platform evidence. The least-privilege and offline boundaries can be carried forward unchanged unless those fixes introduce new capabilities.
