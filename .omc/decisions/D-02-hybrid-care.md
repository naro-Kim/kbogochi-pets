# D-02 — Hybrid Care Topology

- **Status:** APPROVED
- **Date recorded:** 2026-08-21
- **Decision owner:** Head Manager
- **Implementation owner:** Frontend & Gameplay Engineer
- **Consulted:** UX & Pixel Designer; Tauri/Rust Platform Engineer
- **Approver:** User / Product Owner
- **Source:** Deep-interview Round 9 user answer; reflected in the role contracts as the hybrid care loop
- **Gates:** G1 contract freeze and G4 care-loop acceptance

## Decision

The first prototype uses hybrid care. Training, Play, and Rest are timed activities and share the single active-activity slot. Eat is an immediate durable transition available only while idle. Costume and status/ability inspection remain available while a timed activity is active. Costume persists appearance only and never changes abilities, conditions, inventory, currency, or activity timing.

Play and Rest use the same UTC start/completion, planned-outcome, completion-receipt, acknowledgement, CAS, and exactly-once rules as Training. Eat uses one immediate durable transition with the same stable-transition-ID retry protection but creates no timed activity or completion receipt.

## Still open

D-02 settles topology, not numeric balance. D-01 still controls durations, eligibility thresholds, initial values, and signed condition/ability effects. Fixture values must remain visibly labelled until D-01 is approved.

## Acceptance effect

QA must verify Eat's durable immediate effect; Play/Rest completion effects and receipts; mutual exclusion of Training/Play/Rest; Eat disabled while active; Costume persistence with no stat effect; and Costume/status availability during an activity.

