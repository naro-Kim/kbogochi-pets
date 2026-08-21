# D-08 — V1 Name and Contract Bounds

- **Status:** APPROVED TECHNICAL DEFAULT — reversible and subject to user change
- **Date recorded:** 2026-08-21
- **Decision owner:** Head Manager
- **Semantic implementation owner:** Frontend & Gameplay Engineer
- **Canonical machine-contract owner:** Tauri/Rust Platform Engineer (`docs/contracts/**`)
- **Approver:** Head Manager under prototype technical-default authority
- **Verifier:** QA & Release Verifier
- **Gates:** G1 canonical contract/fixture freeze and G2 persistence scaffold

## Decision

Use these conservative v1 limits in both TypeScript runtime validation and Rust/schema boundary validation:

- Normalize pet names to Unicode NFC and trim outer whitespace before validation.
- A pet name is 1–20 Unicode grapheme clusters and at most 80 UTF-8 bytes.
- Allowed name content is Unicode letters or decimal numbers, plus a single internal ASCII space, hyphen (`-`), or apostrophe (`'`). Separators cannot lead, trail, or repeat. Control characters, line breaks, bidi controls, and invisible format characters are rejected.
- Stable catalog/asset/entity identifiers are 1–64 ASCII characters matching `[a-z0-9][a-z0-9._-]{0,63}`. UUID-shaped generated IDs fit this bound after lowercasing.
- Presentation/message IDs are at most 128 ASCII characters under the same safe identifier alphabet.
- The serialized gameplay save envelope is at most 1 MiB before deserialization/allocation.
- There is exactly zero or one pet and zero or one active activity.
- `costumeSlots` has at most 16 known keys; outcome maps contain only the 10 ability and 3 condition keys; `cappedKeys` has at most 13 unique known keys.
- Completion receipts are capped at 20 and commit-ledger records at 64 under D-10 eviction rules. Any separate consented analytics queue is capped at 100 events and remains unavailable until D-05 permits it.
- JSON nesting depth is at most 16; unknown properties are rejected in current-schema machine contracts unless a field is explicitly declared forward-compatible.
- UTC instants must be strict RFC 3339 values with an explicit offset and are normalized to `Z`; malformed or out-of-order instants are rejected.

## Rationale and reversibility

The limits are generous for one pet yet small enough to bound allocation and fixture coverage. Unicode letters/numbers support Korean and other names while excluding ambiguous control content. A future version may widen these values through a schema version, migration analysis, updated cross-language fixtures, and QA evidence; existing valid names must not become invalid silently.

## Required evidence

Canonical `docs/contracts/**` fixtures must cover exact minimum/maximum boundaries, one over each bound, invalid Unicode/control cases, maximum file size, bounded lists, unknown fields, and identical accept/reject results in TypeScript and Rust.

