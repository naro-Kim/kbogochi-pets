# D-10 — Completion Receipt, Presentation, and Ledger Retention

- **Status:** APPROVED TECHNICAL DEFAULT — reversible and subject to user change
- **Date recorded:** 2026-08-21
- **Decision owner:** Head Manager
- **Receipt-policy implementation owner:** Frontend & Gameplay Engineer
- **Canonical persistence-contract owner:** Tauri/Rust Platform Engineer (`docs/contracts/**`)
- **Approver:** Head Manager under prototype technical-default authority
- **Verifier:** QA & Release Verifier
- **Gates:** G1 receipt/IPC contract and shared fixture, G4 care receipts, G5 exactly-once/retention, and G8 release evidence

## Authoritative receipt shape

The game-system receipt model is authoritative. Every completion receipt contains `activityId`, `definitionId`, `resolvedAt`, `acknowledgedAt`, and an `AppliedOutcome` with the requested outcome, effective ability deltas, effective condition deltas, and unique capped keys. The canonical shared valid fixture must prove a capped result where requested and effective deltas differ.

## Presentation policy

- A normal valid state has at most one unacknowledged completion receipt.
- While any receipt is unacknowledged, all save-mutating actions are blocked until acknowledgement commits: Train, Eat, Play, Rest, and Costume changes. Status inspection and recovery/navigation remain available.
- Bootstrap/resume presents the unacknowledged receipt before normal room interaction. A close/relaunch before acknowledgement presents the same receipt again without reapplying its outcome.
- If migration/recovery encounters multiple structurally valid unacknowledged receipts, present them deterministically oldest `resolvedAt` first, tie-breaking by `activityId`, and acknowledge them one at a time. New mutations stay blocked until none remain.
- Acknowledgement is a separate durable transition. Only its committed/already-committed response removes the result from pending presentation.

## Retention and retry policy

- Retain at most 20 completion receipts. Never evict an unacknowledged receipt. Before appending a new receipt, evict the oldest acknowledged receipts by `resolvedAt`, then `activityId`, until the new total is 20 or fewer.
- A state exceeding the receipt bound or containing more than one unacknowledged receipt outside the recovery rule is rejected or enters typed recovery; it is never truncated silently on load.
- Retain at most 64 total commit-ledger entries. Records needed by an active activity or unacknowledged receipt are pinned and are never eviction candidates until the subject becomes terminal/acknowledged; each record therefore carries its transition kind and optional subject activity ID. Before appending, evict the oldest unpinned records to remain at 64 or fewer. If no safe candidate exists, return a typed capacity error and do not mutate.
- `alreadyCommitted` with the original committed snapshot/outcome is guaranteed only while the transition record remains in the ledger. The response contract must not claim an indefinite guarantee.
- After ledger eviction, replay may return a typed terminal/precondition result rather than the historical snapshot, but it must never mutate stale state. Resolve replay is structurally blocked because the matching active activity is absent or its terminal receipt exists; acknowledgement replay is a no-op/precondition result if the receipt is already acknowledged or evicted.

## Rationale and reversibility

Blocking new mutations while a result is pending makes the normal state one-receipt-at-a-time, avoids a confusing result inbox, and lets the prototype protect crash-safe presentation with a small bounded history. The 20/64 limits are intentionally modest. A later result inbox or longer retry horizon requires a versioned contract/migration and new eviction/fault evidence, but does not change game balance.

## Required evidence

QA must cover pending-result relaunch, lost acknowledgement response, oldest-first recovery presentation, mutation blocking, 20th/21st receipt eviction, pinned ledger behavior beyond 64 ordinary commits, retry inside the guaranteed horizon, replay after eviction, and no duplicate outcome at every point.
