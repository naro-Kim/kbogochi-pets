# Frontend Domain Handoff — P1.5

- **Status:** Frontend ACCEPTED canonical save schema `1` and IPC contract `1`;
  independent QA contract verification remains separate.
- **Contract:** frontend semantic `0.1.1-stage-1`; acknowledged machine save `1`
  and IPC `1` on 2026-08-21
- **Owner:** Frontend & Gameplay Engineer
- **Source decisions:** D-02 hybrid care, D-08 bounds, D-10 receipt/ledger retention
- **Dependency status:** P1.5/P1.6 cross-owner interface mapping is accepted.
  QA fixture coverage and independent G1 verdict remain separately gated.
- **Changed file:** `docs/product/frontend-domain-contract.md`
- **No implementation:** No application source, package configuration, or
  `docs/contracts/**` files were created or changed.

## Delivered semantic agreement

1. Branded TypeScript-semantic entities for pet, appearance, conditions, both
   ability tracks, timed activity, receipt, applied outcome, snapshot, revision,
   and bounded commit ledger.
2. An authoritative completion receipt with `activityId`, `definitionId`,
   `resolvedAt`, `acknowledgedAt`, and `AppliedOutcome.requested`, effective
   ability/condition deltas, and unique capped keys.
3. The exact D-10 reason `completion-receipt-pending`, which blocks **Train,
   Eat, Play, Rest, and Costume** mutations while any receipt is unacknowledged.
4. Every D-08 name, ID, message-ID, byte, collection, save-size, depth, and UTC
   bound, while keeping D-01 balance values strictly symbolic.
5. Revision/CAS, stable transition-ID retry, retained-ledger `alreadyCommitted`,
   64-entry qualified lost-response behavior, `retryHorizonExceeded`, and no
   automatic replay for expired Eat/Costume mutations.
6. JSON-serializable symbolic vectors for all four drills, Eat/Play/Rest,
   Costume topology, all-mutation pending-receipt blocking, capped outcomes,
   ledger horizon, and receipt retention/recovery order.

## Required receiver actions

### Rust / P1.6

- Frontend acknowledges the published v1 schemas and adapter mapping. Future
  breaking changes still require a version bump and renewed adapter review.
- Preserve the accepted top-level latest `snapshot` plus retained
  `alreadyCommitted.committed` split. Frontend will use the former for current
  store state and the latter only for the original transition result/outcome.
- Keep canonical fixture corrections and coverage under Rust ownership; this
  handoff does not authorize Frontend edits under `docs/contracts/**`.

### QA / P1.1 and independent review

- Map every vector to acceptance evidence. Verify all D-08 min/max/over-limit
  boundaries in TypeScript and Rust, plus the receipt/ledger capacities.
- Verify `now <`, `==`, and `>` completion boundaries; retained versus expired
  lost responses; no replay of expired immediate mutations; and all five
  pending-receipt blocks.
- Confirm that receipt presentation after relaunch never reapplies deltas and
  that recovery presentation sorts by `resolvedAt`, then `activityId`.

## Known gaps and risks

- D-01 numeric product balance remains intentionally undecided; all symbols
  require an explicit fixture-only table before automated vectors can execute.
- Product/game-system authority is reconciled for this mapping; any later
  semantic change still requires a versioned adapter review.
- Canonical fixture completeness/invariant approval is owned by Rust and QA;
  Frontend acceptance covers semantic compatibility and adapter usability.

## Verification

- Documentation was checked against D-02, D-08, D-10, the Stage 1 P1.5 plan,
  native boundary, canonical save/IPC v1 files and fixtures, technical
  architecture retry semantics, and the latest independent critique.
- Final refresh confirmed the pending-receipt response now carries its required
  pinned `resolveActivity` ledger entry and retained committed outcome.
- Detailed signed acceptance: `.omc/reviews/frontend-contract-acceptance.md`.
- `git diff --check` is required after all active Stage 1 authors finish because
  the shared worktree may contain concurrent changes.
