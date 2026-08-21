#!/usr/bin/env node

import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const outputRoot = resolve(process.argv[2] ?? "/tmp/kbogochi-contract-boundaries");
const validRoot = resolve(outputRoot, "valid");
const invalidRoot = resolve(outputRoot, "invalid");
const preparseRoot = resolve(outputRoot, "preparse");
const scenarioRoot = resolve(outputRoot, "scenarios");

rmSync(outputRoot, { recursive: true, force: true });
mkdirSync(validRoot, { recursive: true });
mkdirSync(invalidRoot, { recursive: true });
mkdirSync(preparseRoot, { recursive: true });
mkdirSync(scenarioRoot, { recursive: true });

const appearance = {
  bodyPresetId: "body.preset-rookie",
  bodyTypeId: "body.type-compact",
  colorId: "color.sunset",
  hairId: "hair.short-side-part",
  faceId: "face.cheerful",
  eyesId: "eyes.round",
  lipsId: "lips.smile",
  costumeSlots: {}
};

const pet = {
  id: "pet-001",
  name: "Rookie",
  appearance,
  conditions: { health: 50, mood: 50, energy: 50 },
  abilities: {
    pitching: {
      velocity: 10,
      control: 10,
      movement: 10,
      pitcherFielding: 10,
      pitchingStamina: 10
    },
    positionPlayer: {
      contact: 10,
      power: 10,
      fielding: 10,
      throwing: 10,
      speed: 10
    }
  }
};

const emptyGame = () => ({
  pet: structuredClone(pet),
  activeActivity: null,
  completionReceipts: []
});

const envelope = (game = emptyGame()) => ({
  schemaVersion: 1,
  revision: 0,
  writtenAt: "2030-01-01T00:00:00.000Z",
  ledgerFloorRevision: 0,
  commitLedger: [],
  game
});

const outcomeKeys = [
  "velocity",
  "control",
  "movement",
  "pitcherFielding",
  "pitchingStamina",
  "contact",
  "power",
  "fielding",
  "throwing",
  "speed",
  "health",
  "mood",
  "energy"
];

const appliedOutcome = (presentationId = "result.tee") => ({
  requested: {
    abilityDeltas: { contact: 1 },
    conditionDeltas: { energy: -1 },
    presentationId
  },
  appliedAbilityDeltas: { contact: 0 },
  appliedConditionDeltas: { energy: 0 },
  cappedKeys: ["contact", "energy"]
});

const receipt = (index, overrides = {}) => ({
  activityId: `activity-receipt-${String(index).padStart(2, "0")}`,
  definitionId: "tee-batting",
  resolvedAt: `2030-01-01T00:00:${String(index).padStart(2, "0")}.000Z`,
  outcome: appliedOutcome(),
  acknowledgedAt: `2030-01-01T00:01:${String(index).padStart(2, "0")}.000Z`,
  ...overrides
});

const withName = (name) => {
  const result = envelope();
  result.game.pet.name = name;
  return result;
};

const withPresentationId = (presentationId) => {
  const game = emptyGame();
  game.completionReceipts = [receipt(0, { outcome: appliedOutcome(presentationId) })];
  return envelope(game);
};

const withCappedKeys = (cappedKeys) => {
  const game = emptyGame();
  const outcome = appliedOutcome();
  outcome.cappedKeys = cappedKeys;
  game.completionReceipts = [receipt(0, { outcome })];
  return envelope(game);
};

const ledgerEntry = (index, pinned = false) => {
  const game = emptyGame();
  const revision = index + 1;
  return {
    transitionId: `transition-ledger-${String(index).padStart(2, "0")}`,
    kind: "applyImmediateCare",
    revision,
    subjectActivityId: null,
    pinned,
    requestDigest: revision.toString(16).padStart(64, "0"),
    committed: {
      revision,
      writtenAt: "2030-01-01T00:00:00.000Z",
      game,
      outcome: null
    }
  };
};

const withLedger = (count, pinned = false) => {
  const result = envelope();
  result.revision = count;
  result.ledgerFloorRevision = count === 0 ? 0 : 1;
  result.commitLedger = Array.from({ length: count }, (_, index) => ledgerEntry(index, pinned));
  return result;
};

const writeJson = (folder, name, value) => {
  writeFileSync(resolve(folder, name), `${JSON.stringify(value, null, 2)}\n`, "utf8");
};

const cases = [];
const record = (file, gate, schema, runtime, purpose, contract = "save-v1") => {
  cases.push({ file, contract, gate, schema, runtime, purpose });
};

const graphemes = (value) => [
  ...new Intl.Segmenter("und", { granularity: "grapheme" }).segment(value)
].length;

const name20 = "abcdefghijklmnopqrst";
const name21 = `${name20}u`;
const fourByteLetter = "𐐀";
const name80Bytes = fourByteLetter.repeat(20);
const name81Bytes = `${name80Bytes}a`;
const rawNfcTrimName = "  Cafe\u0301  ";
const normalizedNfcTrimName = "Café";

assert.equal(graphemes(name20), 20);
assert.equal(graphemes(name21), 21);
assert.equal(graphemes(name80Bytes), 20);
assert.equal(Buffer.byteLength(name80Bytes, "utf8"), 80);
assert.equal(Buffer.byteLength(name81Bytes, "utf8"), 81);
assert.notEqual(rawNfcTrimName, rawNfcTrimName.normalize("NFC").trim());
assert.equal(rawNfcTrimName.normalize("NFC").trim(), normalizedNfcTrimName);

writeJson(scenarioRoot, "name-nfc-trim-normalization.json", {
  operation: "normalizePetName",
  input: rawNfcTrimName,
  expectedNormalized: normalizedNfcTrimName,
  expectedGraphemeCount: 4,
  expectedUtf8Bytes: 5,
  expectedValidation: "accept"
});
record(
  "scenarios/name-nfc-trim-normalization.json",
  "not applicable",
  "not applicable",
  "normalize to NFC, trim outer whitespace, then accept",
  "D-08 normalization order and canonical persisted value",
  "name-normalization-v1"
);

writeJson(validRoot, "name-20-graphemes.json", withName(name20));
record("valid/name-20-graphemes.json", "accept", "accept", "accept", "D-08 exact grapheme maximum");
writeJson(invalidRoot, "name-21-graphemes.json", withName(name21));
record("invalid/name-21-graphemes.json", "accept", "reject", "reject", "D-08 grapheme maximum plus one");
writeJson(validRoot, "name-80-bytes.json", withName(name80Bytes));
record("valid/name-80-bytes.json", "accept", "accept", "accept", "D-08 exact UTF-8 byte maximum using 20 Unicode letters");
writeJson(invalidRoot, "name-81-bytes.json", withName(name81Bytes));
record("invalid/name-81-bytes.json", "accept", "reject", "reject", "D-08 UTF-8 byte maximum plus one; necessarily also 21 graphemes under the allowed alphabet");
writeJson(validRoot, "name-separator-space.json", withName("Ace One"));
record("valid/name-separator-space.json", "accept", "accept", "accept", "D-08 single internal ASCII-space separator");
writeJson(validRoot, "name-separator-hyphen.json", withName("Ace-One"));
record("valid/name-separator-hyphen.json", "accept", "accept", "accept", "D-08 single internal hyphen separator");
writeJson(validRoot, "name-separator-apostrophe.json", withName("Ace'One"));
record("valid/name-separator-apostrophe.json", "accept", "accept", "accept", "D-08 single internal apostrophe separator");
writeJson(invalidRoot, "name-separator-leading.json", withName("-Ace"));
record("invalid/name-separator-leading.json", "accept", "reject", "reject", "D-08 leading separator rejection");
writeJson(invalidRoot, "name-separator-trailing.json", withName("Ace'"));
record("invalid/name-separator-trailing.json", "accept", "reject", "reject", "D-08 trailing separator rejection");
writeJson(invalidRoot, "name-separator-repeated-space.json", withName("Ace  One"));
record("invalid/name-separator-repeated-space.json", "accept", "reject", "reject", "D-08 repeated ASCII-space separator rejection");
writeJson(invalidRoot, "name-separator-repeated-hyphen.json", withName("Ace--One"));
record("invalid/name-separator-repeated-hyphen.json", "accept", "reject", "reject", "D-08 repeated hyphen separator rejection");
writeJson(invalidRoot, "name-separator-repeated-apostrophe.json", withName("Ace''One"));
record("invalid/name-separator-repeated-apostrophe.json", "accept", "reject", "reject", "D-08 repeated apostrophe separator rejection");
writeJson(invalidRoot, "name-line-break.json", withName("Ace\nOne"));
record("invalid/name-line-break.json", "accept", "reject", "reject", "D-08 line-break rejection");
writeJson(invalidRoot, "name-control.json", withName("Ace\u0007One"));
record("invalid/name-control.json", "accept", "reject", "reject", "D-08 non-line-break control rejection");
writeJson(invalidRoot, "name-bidi.json", withName("Ace\u202eOne"));
record("invalid/name-bidi.json", "accept", "reject", "reject", "D-08 bidi-control rejection");
writeJson(invalidRoot, "name-invisible-format.json", withName("Ace\u200bOne"));
record("invalid/name-invisible-format.json", "accept", "reject", "reject", "D-08 invisible format-character rejection");

const presentation128 = "p".repeat(128);
const presentation129 = "p".repeat(129);
assert.equal(presentation128.length, 128);
assert.equal(presentation129.length, 129);
writeJson(invalidRoot, "presentation-id-128-unknown.json", withPresentationId(presentation128));
record("invalid/presentation-id-128-unknown.json", "accept", "accept", "reject", "D-08 exact presentation-ID maximum passes shape validation but is rejected by the schema-v1 catalog allowlist");
writeJson(invalidRoot, "presentation-id-129.json", withPresentationId(presentation129));
record("invalid/presentation-id-129.json", "accept", "reject", "reject", "D-08 presentation-ID maximum plus one");
writeJson(invalidRoot, "presentation-id-uppercase.json", withPresentationId("Result.fixture.v1"));
record("invalid/presentation-id-uppercase.json", "accept", "reject", "reject", "D-08 lowercase safe-alphabet requirement");
writeJson(invalidRoot, "presentation-id-slash.json", withPresentationId("result/fixture/v1"));
record("invalid/presentation-id-slash.json", "accept", "reject", "reject", "D-08 unsafe presentation-ID alphabet rejection");

const malformedUtc = envelope();
malformedUtc.writtenAt = "not-a-timestamp";
writeJson(invalidRoot, "utc-malformed.json", malformedUtc);
record("invalid/utc-malformed.json", "accept", "reject", "reject", "D-08 malformed UTC rejection");
const missingOffsetUtc = envelope();
missingOffsetUtc.writtenAt = "2030-01-01T00:00:00";
writeJson(invalidRoot, "utc-missing-offset.json", missingOffsetUtc);
record("invalid/utc-missing-offset.json", "accept", "reject", "reject", "D-08 missing-offset UTC rejection");
const acknowledgedBeforeResolved = envelope();
acknowledgedBeforeResolved.game.completionReceipts = [receipt(5, {
  resolvedAt: "2030-01-01T00:00:05.000Z",
  acknowledgedAt: "2030-01-01T00:00:04.999Z"
})];
writeJson(invalidRoot, "acknowledged-before-resolved.json", acknowledgedBeforeResolved);
record("invalid/acknowledged-before-resolved.json", "accept", "accept", "runtime reject", "D-10 acknowledgement timestamp must not precede resolution");

const capped13 = withCappedKeys(outcomeKeys);
assert.equal(capped13.game.completionReceipts[0].outcome.cappedKeys.length, 13);
assert.equal(new Set(capped13.game.completionReceipts[0].outcome.cappedKeys).size, 13);
writeJson(validRoot, "capped-keys-13.json", capped13);
record("valid/capped-keys-13.json", "accept", "accept", "accept", "D-08 exact unique capped-key maximum");
const capped14 = withCappedKeys([...outcomeKeys, "velocity"]);
assert.equal(capped14.game.completionReceipts[0].outcome.cappedKeys.length, 14);
writeJson(invalidRoot, "capped-keys-14.json", capped14);
record("invalid/capped-keys-14.json", "accept", "reject", "reject", "D-08 capped-key maximum plus one and duplicate rejection");
const unknownOutcome = withCappedKeys(["contact"]);
unknownOutcome.game.completionReceipts[0].outcome.requested.abilityDeltas.curveball = 1;
writeJson(invalidRoot, "unknown-outcome-key.json", unknownOutcome);
record("invalid/unknown-outcome-key.json", "accept", "reject", "reject", "D-08 unknown outcome-map key rejection");
writeJson(invalidRoot, "unknown-capped-key.json", withCappedKeys(["curveball"]));
record("invalid/unknown-capped-key.json", "accept", "reject", "reject", "D-08 unknown capped-key rejection");

const receipts20 = envelope();
receipts20.game.completionReceipts = Array.from({ length: 20 }, (_, index) => receipt(index));
assert.equal(receipts20.game.completionReceipts.length, 20);
writeJson(validRoot, "receipts-20.json", receipts20);
record("valid/receipts-20.json", "accept", "accept", "accept", "D-08 exact receipt maximum");
const receipts21 = structuredClone(receipts20);
receipts21.game.completionReceipts.push(receipt(20));
assert.equal(receipts21.game.completionReceipts.length, 21);
writeJson(invalidRoot, "receipts-21.json", receipts21);
record("invalid/receipts-21.json", "accept", "reject", "reject", "D-08 receipt maximum plus one; never silently truncate");

const oldestTieB = receipt(0, {
  activityId: "activity-b-oldest",
  resolvedAt: "2030-01-01T00:00:00.000Z",
  acknowledgedAt: "2030-01-01T00:01:00.000Z"
});
const oldestTieA = receipt(0, {
  activityId: "activity-a-oldest",
  resolvedAt: "2030-01-01T00:00:00.000Z",
  acknowledgedAt: "2030-01-01T00:01:00.000Z"
});
const laterReceipts = Array.from({ length: 18 }, (_, index) => receipt(index + 1, {
  activityId: `activity-later-${String(index + 1).padStart(2, "0")}`
}));
const evictionInput = [oldestTieB, ...laterReceipts, oldestTieA];
const appendedReceipt = receipt(30, {
  activityId: "activity-new",
  resolvedAt: "2030-01-01T00:00:30.000Z",
  acknowledgedAt: null
});
assert.equal(evictionInput.length, 20);
const sortedEvictionCandidates = [...evictionInput]
  .filter((item) => item.acknowledgedAt !== null)
  .sort((left, right) => left.resolvedAt.localeCompare(right.resolvedAt) || left.activityId.localeCompare(right.activityId));
assert.equal(sortedEvictionCandidates[0].activityId, "activity-a-oldest");
writeJson(scenarioRoot, "acknowledged-receipt-eviction-order.json", {
  operation: "appendCompletionReceipt",
  capacity: 20,
  input: {
    completionReceipts: evictionInput,
    append: appendedReceipt
  },
  expected: {
    evictedActivityIds: ["activity-a-oldest"],
    retainedCount: 20,
    retainedPendingActivityIds: ["activity-new"],
    order: "oldest resolvedAt, then lexical activityId",
    revisionIncrement: 1,
    mutationCount: 1
  }
});
record(
  "scenarios/acknowledged-receipt-eviction-order.json",
  "accept",
  "each receipt accepts; scenario wrapper not applicable",
  "evict activity-a-oldest, append activity-new, retain 20",
  "D-10 acknowledged eviction order with resolvedAt tie-break by activityId",
  "receipt-retention-v1"
);

const ledger64 = withLedger(64);
assert.equal(ledger64.commitLedger.length, 64);
writeJson(validRoot, "ledger-64.json", ledger64);
record("valid/ledger-64.json", "accept", "accept", "accept", "D-08 exact ledger maximum");
const ledger65 = withLedger(65);
assert.equal(ledger65.commitLedger.length, 65);
writeJson(invalidRoot, "ledger-65.json", ledger65);
record("invalid/ledger-65.json", "accept", "reject", "reject", "D-08 ledger maximum plus one");
const allPinned = withLedger(64, true);
assert.equal(allPinned.commitLedger.length, 64);
assert.ok(allPinned.commitLedger.every((entry) => entry.pinned));
writeJson(validRoot, "ledger-all-pinned-capacity.json", allPinned);
record("valid/ledger-all-pinned-capacity.json", "accept", "accept", "capacityError on append with no mutation", "D-10 no safe eviction candidate");

const retainedBoundarySnapshot = structuredClone(ledger64);
const retainedBoundaryEntry = retainedBoundarySnapshot.commitLedger[0];
const retainedAlreadyCommitted = {
  contractVersion: 1,
  command: "commit_transition",
  tag: "alreadyCommitted",
  snapshot: retainedBoundarySnapshot,
  committed: structuredClone(retainedBoundaryEntry.committed)
};
assert.equal(retainedBoundarySnapshot.commitLedger.length, 64);
assert.equal(retainedBoundaryEntry.revision, retainedBoundarySnapshot.ledgerFloorRevision);
assert.equal(retainedAlreadyCommitted.snapshot.revision, 64);
assert.equal(retainedAlreadyCommitted.committed.revision, 1);
writeJson(validRoot, "retained-already-committed-boundary.json", retainedAlreadyCommitted);
record(
  "valid/retained-already-committed-boundary.json",
  "accept",
  "accept IPC v1",
  "alreadyCommitted; current revision remains 64; original committed revision remains 1; no mutation",
  "D-10 oldest retained transition at ledger floor preserves bounded idempotent response",
  "ipc-v1"
);

const baseBytes = Buffer.from(JSON.stringify(envelope()), "utf8");
const writeSized = (name, size) => {
  assert.ok(baseBytes.length <= size);
  const output = Buffer.concat([baseBytes, Buffer.alloc(size - baseBytes.length, 0x20)]);
  assert.equal(output.length, size);
  writeFileSync(resolve(preparseRoot, name), output);
};
writeSized("save-1048575-bytes.json", 1048575);
record("preparse/save-1048575-bytes.json", "accept", "accept", "accept", "D-08 1 MiB minus one");
writeSized("save-1048576-bytes.json", 1048576);
record("preparse/save-1048576-bytes.json", "accept", "accept", "accept", "D-08 exact 1 MiB maximum");
writeSized("save-1048577-bytes.json", 1048577);
record("preparse/save-1048577-bytes.json", "reject before parse", "not run", "not run", "D-08 1 MiB maximum plus one");

const nested = (depth) => {
  let value = 0;
  for (let index = 0; index < depth; index += 1) value = { child: value };
  return value;
};
const jsonDepth = (value) => {
  if (value === null || typeof value !== "object") return 0;
  const values = Array.isArray(value) ? value : Object.values(value);
  return 1 + (values.length === 0 ? 0 : Math.max(...values.map(jsonDepth)));
};
const depth16 = { ...envelope(), depthProbe: nested(15) };
const depth17 = { ...envelope(), depthProbe: nested(16) };
assert.equal(jsonDepth(depth16), 16);
assert.equal(jsonDepth(depth17), 17);
writeJson(preparseRoot, "depth-16.json", depth16);
record("preparse/depth-16.json", "accept", "reject unknown depthProbe", "not run", "D-08 exact parser-depth maximum; schema rejection occurs only after the depth gate passes");
writeJson(preparseRoot, "depth-17.json", depth17);
record("preparse/depth-17.json", "reject before schema", "not run", "not run", "D-08 parser-depth maximum plus one");

const manifest = {
  fixtureVersion: "d08-d10-v1",
  deterministic: true,
  generatedBy: "docs/contracts/tools/generate-boundary-fixtures.mjs",
  outputRoot,
  classificationSemantics: {
    gate: "Preallocation/parser admission result. A rejection here prevents JSON/schema/runtime processing.",
    schema: "Portable save-v1 or ipc-v1 JSON Schema result; not-applicable scenario wrappers are checked by exact generator assertions.",
    runtime: "Normative D-08/D-10 validation or transition result after schema admission. Every rejection/capacity/retry result is no-mutation."
  },
  depthConvention: "A scalar has depth 0; each containing object or array adds 1; the document root is included.",
  cases
};
writeJson(outputRoot, "manifest.json", manifest);

console.log(JSON.stringify({ outputRoot, caseCount: cases.length }, null, 2));
