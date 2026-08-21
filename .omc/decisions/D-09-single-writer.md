# D-09 — Single-Writer Concurrency Policy

- **Status:** APPROVED TECHNICAL DEFAULT — reversible and subject to user change
- **Date recorded:** 2026-08-21
- **Decision owner:** Head Manager
- **Implementation owner:** Tauri/Rust Platform Engineer
- **Consulted:** Frontend & Gameplay Engineer
- **Approver:** Head Manager under prototype technical-default authority
- **Verifier:** QA & Release Verifier
- **Gates:** G1 native contract, G2 native scaffold, G3 persistence, and G7 actual-platform evidence

## Decision

The prototype is a single-writer application. Use a reviewed Tauri-compatible single-instance mechanism so a second launch against the same application identity and app-data directory cannot become a writer. The second launch may activate/focus the existing main window, then must exit without reading a mutable snapshot into a competing UI or sending user-controlled save data.

Inside the accepted process, serialize every load/commit/reset operation through one application-owned queue or mutex. Revision compare-and-swap and stable transition IDs remain mandatory defenses; single-instance enforcement does not replace CAS, atomic replacement, or recovery.

If single-instance setup fails or cannot establish ownership, enter a typed read-only/fatal startup state and perform no save mutation. Do not fall back silently to two independent writers. Cross-process file locking is the reserved alternative if actual-platform evidence shows the single-instance mechanism is unreliable; adopting it requires a reviewed D-09 revision and new fault tests.

## Required evidence

An automated/native integration test or reproducible harness starts two processes against the same temporary app-data directory and proves exactly one writer, no lost revision, no duplicate activity, and no corrupt/interleaved save. QA repeats launch behavior on actual Windows and macOS release candidates. An in-process mutex test alone does not pass D-09.

