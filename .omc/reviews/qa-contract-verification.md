# QA Contract Verification — Save/IPC V1

## Verdict

**PASS — the Stage 1 canonical save/IPC contract, deterministic D-08/D-10 boundary corpus, receipt invariant, frontend/native mapping, and G1 mechanism contracts satisfy the Plan v1.2 G1 contract gate.**

This is a G1 document/schema/fixture verdict. It does not claim implemented TypeScript/Rust validator parity, native two-process execution, packaged-platform behavior, or release readiness. Those remain assigned to G2, G7, and G8.

## Accepted identities

| Artifact | Identity reviewed | Result |
|---|---|---|
| `docs/contracts/save/schema-v1.json` | Save schema `1`, Draft 2020-12 declaration | PASS |
| `docs/contracts/ipc/commands-v1.json` | IPC contract `1`, Draft 2020-12 declaration | PASS |
| `docs/contracts/tools/generate-boundary-fixtures.mjs` | Deterministic corpus `d08-d10-v1` | PASS |
| Canonical checked-in fixtures under `docs/contracts/**` | 17 indexed save/IPC examples plus 2 schemas | PASS |
| `docs/architecture/native-boundary.md` | P1.6; save `1`, IPC `1` | PASS |
| `docs/product/frontend-domain-contract.md` | Frontend semantic `0.1.1-stage-1` | PASS |
| `.omc/reviews/frontend-contract-acceptance.md` | Frontend signed acceptance of save `1` / IPC `1` | PASS |
| `.omc/plans/first-prototype-plan.md` | Plan `1.2` | PASS for G1 gate ordering |
| `.omc/decisions/D-01-game-balance.md` | Delivered symbolic proposal; approval deferred to G4/G5 | PASS for G1 deferral record |
| D-08, D-09, D-10 | Approved reversible technical defaults | PASS as governing authority |

Canonical ownership is unambiguous: Rust owns the only machine-contract source under `docs/contracts/**`; Frontend owns gameplay semantics and accepts the v1 adapter mapping; QA owns this independent verdict.

## Execution evidence

### Generator execution

Executed into a disposable directory:

```text
node docs/contracts/tools/generate-boundary-fixtures.mjs /tmp/kbogochi-g1-qa.uzawMr
```

Observed:

- manifest version `d08-d10-v1`;
- `deterministic: true`;
- exactly 40 declared cases and 40 unique matching case files;
- 37 save-v1 cases, 1 IPC-v1 case, 1 name-normalization scenario, and 1 receipt-retention scenario;
- 41 generated JSON files including `manifest.json`, all syntactically valid.

The generator was rerun at `/tmp/kbogochi-g1-qa-repeat.mMKbS1`. All 41 relative files matched byte-for-byte; the only permitted difference was `manifest.outputRoot`. The generator uses fixed values and contains no time, randomness, network, or dependency input.

### Static schema and manifest classification

An independent read-only evaluator resolved Draft 2020-12 references and exercised the schema keywords used by the corpus: `$ref`, `allOf`, `oneOf`, `type`, `const`, `enum`, required/additional properties, string patterns/length, object/array maxima, uniqueness, property names, numeric bounds, and date-time shape.

- Manifest/file integrity: **40/40 PASS**.
- Applicable generated schema classifications: **36/36 PASS**.
- Canonical contract JSON parse: **19/19 PASS**.
- Cross-file/local reference resolution: **43 unique targets, 0 unresolved**.

The evaluator is intentionally limited to G1 static evidence. Normative runtime-only classifications are checked below through exact deterministic assertions but must later run through both implemented validators at G2.

### Independent deterministic assertions

QA independently confirmed:

- NFC then trim maps `  Café  ` to persisted `Café`, with the declared grapheme and byte counts;
- exact name 20/21-grapheme and 80/81-byte boundaries and all separator/control/bidi/format classifications;
- exact 128/129 presentation-ID boundary and unsafe alphabet rejection;
- malformed and missing-offset UTC schema rejection;
- `acknowledgedAt < resolvedAt` is schema-shaped but runtime-invalid;
- capped-key 13/14 boundaries and unknown outcome/capped-key rejection;
- receipt 20/21 and ledger 64/65 classifications;
- all 64 entries in the capacity scenario are pinned, leaving zero declared safe eviction candidates and requiring `capacityError` with no mutation on append;
- receipt eviction selects acknowledged `activity-a-oldest` by `resolvedAt`, then lexical `activityId`, appends once, and retains 20 including the new pending receipt;
- oldest-retained `alreadyCommitted` preserves current revision 64 while returning original committed revision 1 without mutation;
- generated save sizes are exactly 1,048,575, 1,048,576, and 1,048,577 bytes, with the plus-one case rejected before parse;
- generated document depths are exactly 16 and 17 under the root-inclusive convention.

## Contract findings

### Canonical version acceptance — PASS

Frontend semantic `0.1.1-stage-1` explicitly accepts save schema `1` and IPC contract `1`. The recorded adapter mapping covers semantic/wire field renames, required-nullable preconditions, latest authoritative `snapshot` versus retained historical `committed` proof, wire-only ledger metadata, exhaustive response tags, and explicit-offset-to-`Z` normalization. No unresolved frontend/native shape conflict remains.

### Receipt invariant — PASS

The authoritative receipt requires `activityId`, `definitionId`, `resolvedAt`, `outcome`, and nullable `acknowledgedAt`. `AppliedOutcome` requires requested outcome, effective ability/condition deltas, and unique known capped keys. `capped-outcome.json` proves requested/effective differences for contact and energy. The corrected pending-receipt response contains the matching pinned `resolveActivity` ledger record, subject ID, retained result, request digest, and authoritative snapshot.

### D-08 boundary contract — G1 PASS

The generated corpus closes the prior boundary-evidence gap for:

- normalized Unicode names, grapheme/byte limits, separators, controls, bidi, and invisible format characters;
- stable checked-in ID min/max/over-limit examples plus generated presentation-ID/alphabet cases;
- 1 MiB preparse limit and depth 16 gate;
- known outcome maps, capped keys, costume slots, receipts, ledger, and unknown properties;
- malformed/missing-offset and semantically out-of-order UTC;
- schema versus runtime-only classification boundaries.

The manifest records gate, schema, runtime, purpose, and contract identity for every deterministic case. This satisfies D-08's G1 fixture-design requirement. Executable TypeScript/Rust agreement remains a G2 requirement and is not inferred here.

### D-09 single-writer contract — G1 PASS

The native boundary names `tauri-plugin-single-instance`, requires first registration, ignores forwarded user-controlled arguments/save content, limits mutable loading to the owning process, and defines `writerOwnershipUnavailable` without a two-writer fallback. The G2 contract requires a real two-process race harness; G7 repeats it against exact packaged Windows and macOS artifacts. Neither later execution result is required or claimed at G1.

### D-10 receipt/ledger contract — G1 PASS

The schemas, fixtures, generator scenarios, frontend contract, and native boundary consistently:

- block Train, Eat, Play, Rest, and Costume with `completion-receipt-pending` while a receipt is pending;
- permit acknowledgement, presentation, status inspection, navigation, and recovery;
- sort recovery-only pending receipts by `resolvedAt`, then `activityId`;
- preserve the authoritative requested/effective/capped receipt;
- retain 20 receipts without evicting pending results and deterministically evict acknowledged receipts;
- retain 64 ledger records, pin protected records, and return no-mutation capacity when no safe candidate exists;
- guarantee `alreadyCommitted` only inside the retained horizon;
- return no-mutation `retryHorizonExceeded` after the floor and never auto-replay uncertain Eat/Costume.

The generated 20/21, 64/65, all-pinned, eviction-order, and retained-floor cases close the prior G1 evidence gap. Runtime transition behavior remains assigned to G5.

### Plan v1.2 and D-01 ordering — G1 PASS

Plan v1.2 records P1.1–P1.7b as published, recognizes the frontend acceptance and corrected pinned fixture, and limits P1.8 to this corpus/recheck. D-01 now exists as a delivered symbolic proposal. Its fixture-only `0..100` profile is labelled non-product evidence, while Product Owner approval is explicitly required before player-visible care and drill balance at G4/G5. Deferring those numeric choices does not leave an unstated G1 dependency.

## Gate result

- Canonical save/IPC shapes and references: **PASS**
- Deterministic D-08/D-10 corpus and manifest: **PASS**
- Canonical receipt and pinned-ledger invariant: **PASS**
- Frontend/native v1 agreement: **PASS**
- D-09 G1 mechanism/test design: **PASS**
- Plan v1.2 / D-01 G1 ordering: **PASS**
- **Overall independent G1 QA contract verdict: PASS**

No G2, G5, G7, or G8 status changes are implied. Any schema/wire change requires version review and renewed Frontend/QA acceptance; fixture-only additions must preserve the accepted manifest contract.
