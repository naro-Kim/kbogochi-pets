# Canonical Save and IPC Contracts

This directory is the sole machine-contract source for the prototype. Rust owns it; TypeScript and QA consume it. The current contract is:

- `save/schema-v1.json`: persisted gameplay envelope and reusable state definitions;
- `ipc/commands-v1.json`: request/response union for the three native commands;
- `save/fixtures/v1/valid/**`: valid V1 envelope examples;
- `save/fixtures/v1/invalid/**`: syntactically valid JSON that must be rejected or classified before mutation;
- `ipc/fixtures/v1/valid/**`: valid wire messages for high-risk response paths;
- `ipc/fixtures/v1/invalid/**`: syntactically valid JSON that must fail the IPC schema.

## Authority and validation

D-08, D-09, and D-10 are approved technical defaults. They override stale “open” wording in older product documents. JSON Schema covers portable shape constraints; the `x-kbogochi-runtimeConstraints` annotations are normative requirements for both Rust and TypeScript validators where JSON Schema cannot prove grapheme/UTF-8 byte counts, NFC normalization, document byte/depth limits, semantic timestamp order, manifest membership, revision order, topology, pinning, or transition diffs.

Every `.json` file in this directory must parse as JSON, including files under `invalid/`. “Invalid” means invalid against the named schema or runtime contract, never intentionally malformed syntax. A separate byte-oriented Rust fault fixture may be added later for truncated/non-UTF-8 input because that evidence cannot itself be machine-valid JSON.

## Fixture index

| Fixture | Expected result | Purpose |
|---|---|---|
| `save/fixtures/v1/valid/capped-outcome.json` | accept | Authoritative receipt includes `definitionId`; requested contact/energy deltas differ from effective deltas; both keys are capped. Uses fixture-only `0..100` bounds, not release balance. |
| `save/fixtures/v1/valid/bounds-min.json` | accept | One-character entity ID/name, current manifest IDs, empty bounded collections, prototype value minimum, and normalized UTC without fractional seconds. |
| `save/fixtures/v1/valid/bounds-max.json` | accept | 64-character entity ID, 20-character name, all three current manifest costume slots, prototype value maximum, and 13 unique capped keys. Generic schema-only string/cardinality maxima remain covered by the generated boundary corpus, where current catalog/manifest membership is evaluated separately. |
| `save/fixtures/v1/valid/ledger-horizon.json` | accept | Explicit retry floor after older record eviction. |
| `save/fixtures/v1/invalid/name-empty.json` | reject | D-08 minimum name bound. |
| `save/fixtures/v1/invalid/id-over-64.json` | reject | D-08 stable-ID maximum. |
| `save/fixtures/v1/invalid/costume-slots-over-16.json` | reject | D-08 map cardinality. |
| `save/fixtures/v1/invalid/capped-keys-duplicate.json` | reject | D-08 uniqueness requirement. |
| `save/fixtures/v1/invalid/timestamp-order.json` | runtime reject | Valid timestamp strings but `completesAt < startedAt`. |
| `save/fixtures/v1/invalid/unknown-field.json` | reject | Current-schema unknown properties are forbidden. |
| `save/fixtures/v1/invalid/corrupt-save.json` | classify `corrupt` | Syntactically valid JSON with invalid current-schema structure; preserve original and do not mutate. |
| `save/fixtures/v1/invalid/newer-save.json` | classify `incompatibleNewer` | `schemaVersion` is newer; preserve untouched and block writes. |
| `ipc/fixtures/v1/valid/stale-revision-response.json` | accept | CAS conflict returns authoritative revision without mutation. |
| `ipc/fixtures/v1/valid/pending-receipt-block-response.json` | accept | Exact D-10 reason `completion-receipt-pending`; revision/state unchanged. |
| `ipc/fixtures/v1/valid/retry-horizon-response.json` | accept | Evicted transition older than floor returns `retryHorizonExceeded`, authoritative snapshot, and no mutation. |
| `ipc/fixtures/v1/valid/writer-ownership-unavailable.json` | accept | D-09 failure enters typed read-only/fatal startup state. |
| `ipc/fixtures/v1/invalid/unknown-command.json` | reject | No arbitrary native method expansion. |

## Deterministic D-08 boundary corpus

Generate the complete canonical boundary corpus into a disposable directory:

```sh
node docs/contracts/tools/generate-boundary-fixtures.mjs /tmp/kbogochi-contract-boundaries
```

The script deletes and recreates only the exact output directory passed as its argument. It uses fixed values, IDs, UTC instants, ordering, and JSON formatting; it uses no clock, randomness, network, or dependency. The generated `manifest.json` records every file's expected preparse gate, JSON-Schema result, runtime result, and purpose.

The corpus includes:

- NFC-plus-trim normalization, all three allowed internal separators, and leading/trailing/repeated separator rejection;
- names at 20/21 graphemes and 80/81 UTF-8 bytes, plus separate line-break, control, bidi-control, and invisible-format cases;
- presentation IDs at 128/129 characters plus uppercase and slash unsafe-alphabet cases; the 128-character safe-alphabet probe passes schema shape but is runtime-invalid because it is not in the current catalog allowlist;
- save payloads at 1 MiB minus one, exactly 1 MiB, and 1 MiB plus one;
- parser depth 16/17 under the documented root-inclusive convention;
- malformed UTC, missing-offset UTC, and acknowledged-before-resolved ordering;
- receipt arrays at 20/21;
- commit ledgers at 64/65 plus a 64-entry all-pinned append-capacity case;
- capped-key arrays at 13/14, an unknown outcome-map key, and an unknown capped key;
- acknowledged-receipt eviction ordering and the oldest retained `alreadyCommitted` ledger-floor boundary.

| Generated cases | Preparse gate | Schema/runtime classification |
|---|---|---|
| NFC/trim input | not applicable | normalize to `Café`, then accept and persist only the canonical value |
| One internal ASCII space, hyphen, or apostrophe | accept | accept |
| Leading/trailing separator; repeated space/hyphen/apostrophe | accept | reject, no mutation |
| Name 20 graphemes; name 80 bytes; receipts 20; ledger 64; capped keys 13 | accept | accept |
| Presentation ID 128 with safe alphabet but absent from the current catalog | accept | schema accepts; runtime rejects unknown catalog ID |
| Name 21 graphemes; name 81 bytes; line break/control/bidi/invisible format; presentation ID 129/unsafe alphabet; receipts 21; ledger 65; capped keys 14; unknown outcome/capped key | accept | reject, no mutation |
| Malformed or missing-offset UTC | accept bytes/JSON | schema reject, no mutation |
| `acknowledgedAt < resolvedAt` | accept | schema accepts shape; runtime rejects order, no mutation |
| Save 1 MiB − 1; save 1 MiB | accept | parse and schema accept |
| Save 1 MiB + 1 | reject before allocation/parse | schema/runtime not run |
| Depth 16 | accept | JSON parses; schema rejects the deliberate unknown probe |
| Depth 17 | reject before schema | schema/runtime not run |
| Ledger 64, all pinned, then append | accept current envelope | typed `capacityError`, revision/state unchanged |
| Receipt append at capacity with oldest `resolvedAt` tie | accept scenario | evict acknowledged `activity-a-oldest` by lexical tie-break, append once, retain 20 |
| Retry oldest retained transition at `ledgerFloorRevision` | accept IPC | `alreadyCommitted`; current revision 64 and original committed revision 1; no mutation |

The 1 MiB files use legal trailing JSON whitespace after a valid minimal envelope, so the first two parse and remain schema-valid while the plus-one case is rejected before parsing. The depth-16 probe passes the preparse depth gate and then fails current-schema validation because `depthProbe` is intentionally unknown; depth 17 is rejected before schema validation. This isolates the allocation/depth gates without adding a forward-compatible arbitrary nesting field to the save contract.

`name-81-bytes.json` is also 21 graphemes: with D-08's allowed letter/decimal alphabet, one grapheme represented by one Unicode scalar is at most four UTF-8 bytes, so an 81-byte example necessarily crosses the 20-grapheme limit. Both reasons are expected and recorded.

## Fixture-only balance table

Contract examples use this test-only table solely to demonstrate shape and clamping:

| Symbol | Fixture value |
|---|---:|
| `ABILITY_MIN`, `CONDITION_MIN` | 0 |
| `ABILITY_MAX`, `CONDITION_MAX` | 100 |
| capped example requested contact gain | +5 |
| capped example effective contact gain | +2 |
| capped example requested energy cost | -12 |
| capped example effective energy cost | -5 |

These values are not D-01 product balance and must never be presented as final gameplay numbers.

## Consumer protocol

1. Parse only after enforcing the 1 MiB and depth-16 gates.
2. Validate the appropriate JSON Schema plus every normative runtime constraint.
3. Run all valid and invalid fixtures identically in TypeScript and Rust.
4. Treat `snapshot` in IPC as the latest authority. A retained ledger entry's `committed` record preserves the original transition gameplay result/outcome for `alreadyCommitted` without rolling the client back.
5. Never auto-replay `retryHorizonExceeded`. Start/Resolve/Acknowledge may use the documented structural postcondition; Eat/Costume require explicit uncertain recovery.
6. While any receipt is unacknowledged, reject Train, Eat, Play, Rest, and Costume mutation with `completion-receipt-pending` and no revision/state change.

Contract changes require a version bump, migration/retry-horizon impact review, updated fixtures, Frontend adapter review, and independent QA review.
