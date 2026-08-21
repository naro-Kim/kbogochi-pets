# Frontend Acceptance — Canonical Save/IPC Contract v1

## Verdict

**ACCEPT — canonical save schema `1` and IPC contract `1` are compatible with
frontend semantic contract `0.1.1-stage-1` through the explicit adapter mapping
in `docs/product/frontend-domain-contract.md` §6.**

This verdict closes the Frontend↔Rust cross-owner interface-acknowledgement
requirement identified by the Final G1 Independent Recheck. It accepts semantic
compatibility and adapter usability. It does not self-approve Rust fixture
completeness, runtime validators, or QA evidence.

## Reviewed files and versions

| File | Reviewed identity | Result |
|---|---|---|
| `docs/product/frontend-domain-contract.md` | Frontend semantic `0.1.1-stage-1` | Accepted semantic source and adapter mapping |
| `docs/contracts/save/schema-v1.json` | Save schema `1` | Accepted wire shape |
| `docs/contracts/ipc/commands-v1.json` | IPC contract `1` | Accepted request/response/status shape |
| `docs/contracts/README.md` | V1 consumer protocol and fixture-only balance table | Accepted ownership and consumption rules |
| `docs/contracts/save/fixtures/v1/**` | V1 valid/invalid fixture set present on 2026-08-21 | Reviewed for adapter consumption; fixture sufficiency remains QA/Rust-owned |
| `docs/contracts/ipc/fixtures/v1/**` | V1 valid/invalid fixture set present on 2026-08-21 | Reviewed for status/error mapping; fixture validity remains QA/Rust-owned |
| `docs/architecture/native-boundary.md` | P1.6, save `1`, IPC `1` | Accepted native/frontend responsibility split |
| `.omc/reviews/team-prd-critique.md` | Final G1 Independent Recheck | Cross-owner blocker addressed here |

## Accepted intentional mappings

1. Semantic `transitionKind` maps to wire `kind`; `proposed` maps to
   `proposedGame`; adapter adds `contractVersion: 1` and the command tag.
2. Semantic optional activity context maps to the wire's required
   `precondition` object with explicit nullable `petId`, `activeActivityId`, and
   `receiptActivityId`.
3. Domain snapshot/ledger types are projections. Wire-only `writtenAt`,
   `requestDigest`, required-nullable `subjectActivityId`, and retained
   `committed` data remain adapter/native metadata and are never game-authored.
4. Wire `committed.outcome` is required-nullable. It maps to the semantic
   original transition outcome while latest `snapshot` replaces store state.
5. Wire `alreadyCommitted` intentionally carries `{ snapshot, committed }`,
   not the semantic proposal's top-level optional outcome. The adapter reads
   `alreadyCommitted.committed.outcome` as the original result and must never
   roll the store back to historical `committed.game`.
6. Strict RFC 3339 domain input is normalized to `Z` before crossing the v1
   boundary, whose timestamp pattern permits seconds with optional three-digit
   milliseconds only.
7. All load/commit/reset tags, precondition reasons, capacity resources,
   ownership modes, and retryability flags have exhaustive application mappings
   in §6.4. UI logic never parses free-form messages.
8. `completion-receipt-pending` maps exactly and blocks Train, Eat, Play, Rest,
   and Costume. `retryHorizonExceeded` maps to no mutation and structural-proof
   recovery; expired Eat/Costume are never auto-replayed.
9. The corrected pending-receipt response contains one pinned
   `resolveActivity` ledger entry for `activity-tee-001`, with matching retained
   revision and committed outcome; this is adapter-consumable and consistent
   with the D-10 pending-receipt invariant.

## Remaining nonblocking interface issues

- D-01 release balance remains symbolic. The canonical fixture-only `0..100`
  table is accepted only for shape/clamp tests and is not product balance.
- Concrete generated TypeScript wire types and exhaustive adapter tests belong
  to Stage 2 implementation. Their absence is not a Stage 1 interface mismatch.
- Presentation copy for `messageId` values is not frozen; message IDs are
  presentation-only and do not alter adapter branching.
- QA must independently decide whether the canonical fixture corpus satisfies
  every D-08 and D-10 evidence boundary. This Frontend acceptance neither
  waives nor pre-decides that verification.

## Acceptance boundary

Any change to save `schemaVersion`, IPC `contractVersion`, response tag fields,
precondition reason/resource enums, success snapshot/committed authority, UTC
wire form, receipt/outcome shape, D-08 bounds, or D-10 retry behavior requires a
versioned contract change and renewed Frontend adapter review. Additive copy or
documentation clarification that preserves the v1 schema does not.

## Signature

- **Verdict:** ACCEPT
- **Role:** Frontend & Gameplay Engineer
- **Signed:** 2026-08-21 (Asia/Seoul)
- **Accepted versions:** frontend semantic `0.1.1-stage-1`; save schema `1`; IPC
  contract `1`
