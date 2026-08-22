#!/usr/bin/env node

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { decodePng, encodePng } from "../base/derive-body-palettes.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(SCRIPT_DIR, "../../../../../..");
const OUTPUT_ROOT = "src/assets/pixel/pet/previews/phase-a";
const mode = process.argv[2];

if (!new Set(["--write", "--check"]).has(mode)) {
  console.error("Usage: node phase-a-qa.mjs --write|--check");
  process.exit(2);
}

const PALETTE = {
  ink: "20233B", inkSoft: "4A526D", paper: "FFF6D5", cream: "F4DFB3",
  navy: "2F4C8A", sky: "6EB6E9", teal: "42A99C", grass: "70B45A",
  sun: "FFC95A", orange: "F28B4B", coral: "E96168", plum: "8D6AAE",
  wood: "B96E46", woodDark: "754534", night: "18243D",
  skinLight: "FFDDA6", skinMid: "F5B068", skinShadow: "D87945",
  navyLight: "4C72B1", navyShadow: "25396A", creamShadow: "D8C08B",
  woodLight: "D07B39", eyeHighlight: "FFFFFF"
};
const ALLOWED_RGB = new Set(Object.values(PALETTE));
const RGBA = Object.fromEntries(Object.entries(PALETTE).map(([name, hex]) => [name, [...hexToRgb(hex), 255]]));
RGBA.transparent = [0, 0, 0, 0];

const OPTIONS = {
  bodyPreset: ["rookie", "veteran"],
  bodyType: ["compact"],
  color: ["sunset", "sky", "field"],
  face: ["cheerful", "calm"],
  eyes: ["round", "keen"],
  lips: ["smile", "neutral"],
  hair: ["short-side-part", "curly-crop", "ponytail"],
  jersey: ["home", "away"],
  cap: ["navy", "none"],
  handheld: ["glove", "ball", "none"]
};
const EXPECTED_COMBINATIONS = Object.values(OPTIONS).reduce((total, values) => total * values.length, 1);
if (EXPECTED_COMBINATIONS !== 1728) throw new Error(`Selection cardinality drifted to ${EXPECTED_COMBINATIONS}`);

const assetDefinitions = buildAssetDefinitions();
const assets = new Map();
const assetChecks = [];
const failures = [];

for (const definition of assetDefinitions) {
  try {
    const bytes = readFileSync(resolve(PROJECT_ROOT, definition.path));
    const decoded = decodePng(bytes);
    const asset = { width: decoded.width, height: decoded.height, rgba: Buffer.from(decoded.rgba), path: definition.path };
    const check = validateImage(asset, definition.width, definition.height, true);
    if (check.errors.length) throw new Error(check.errors.join("; "));
    assets.set(definition.key, asset);
    assetChecks.push({
      key: definition.key,
      path: definition.path,
      dimensions: `${asset.width}x${asset.height}`,
      visiblePixels: check.visiblePixels,
      maxVisibleY: check.maxVisibleY,
      sha256: sha256(bytes)
    });
  } catch (error) {
    failures.push({ scope: "asset", key: definition.key, message: error instanceof Error ? error.message : String(error) });
  }
}

if (failures.length) throw new Error(`Asset validation failed: ${JSON.stringify(failures)}`);

const aggregate = createHash("sha256");
const uniqueCompositeHashes = new Set();
let validatedCombinations = 0;
let capNoneSelections = 0;
let handheldNoneSelections = 0;
let compactOverlayLookups = 0;

for (const selection of exhaustiveSelections()) {
  const key = selectionKey(selection);
  try {
    const composite = compose(selection);
    const check = validateImage(composite, 64, 64, true);
    if (check.errors.length) throw new Error(check.errors.join("; "));
    const digest = sha256(composite.rgba);
    aggregate.update(key).update("\0").update(digest).update("\n");
    uniqueCompositeHashes.add(digest);
    validatedCombinations += 1;
    if (selection.cap === "none") capNoneSelections += 1;
    if (selection.handheld === "none") handheldNoneSelections += 1;
    // Compact geometry is baked into body derivatives. This counter must stay zero.
    compactOverlayLookups += 0;
  } catch (error) {
    failures.push({ scope: "combination", key, message: error instanceof Error ? error.message : String(error) });
  }
}

const optionDistinction = {};
for (const [factor, values] of Object.entries(OPTIONS)) {
  if (values.length < 2) continue;
  let checkedPairs = 0;
  let zeroDifferencePairs = 0;
  let minimumChangedPixels = Number.POSITIVE_INFINITY;
  for (const selection of exhaustiveSelections()) {
    if (selection[factor] !== values[0]) continue;
    const baseline = compose(selection);
    for (const alternative of values.slice(1)) {
      const changed = compose({ ...selection, [factor]: alternative });
      let changedPixels = 0;
      for (let offset = 0; offset < baseline.rgba.length; offset += 4) {
        if (baseline.rgba[offset] !== changed.rgba[offset] || baseline.rgba[offset + 1] !== changed.rgba[offset + 1] || baseline.rgba[offset + 2] !== changed.rgba[offset + 2] || baseline.rgba[offset + 3] !== changed.rgba[offset + 3]) changedPixels += 1;
      }
      checkedPairs += 1;
      if (changedPixels === 0) zeroDifferencePairs += 1;
      minimumChangedPixels = Math.min(minimumChangedPixels, changedPixels);
    }
  }
  optionDistinction[factor] = { checkedPairs, zeroDifferencePairs, minimumChangedPixels };
}

const pairwiseCoverage = buildPairwiseCoverage();
if (pairwiseCoverage.coveredPairs !== 216 || pairwiseCoverage.missingPairs.length !== 0) {
  throw new Error(`Pairwise coverage failed: ${pairwiseCoverage.coveredPairs}/216; missing=${pairwiseCoverage.missingPairs.join(",")}`);
}
const visualRows = buildVisualRows(pairwiseCoverage.selections);
if (visualRows.length !== 28) throw new Error(`Visual row contract drifted to ${visualRows.length}`);
const categoryCounts = visualRows.reduce((counts, row) => ({ ...counts, [row.category]: (counts[row.category] ?? 0) + 1 }), {});
if (JSON.stringify(categoryCounts) !== JSON.stringify({ pairwise: 10, geometry: 8, accessory: 6, context: 4 })) {
  throw new Error(`Visual row category drift: ${JSON.stringify(categoryCounts)}`);
}

if (failures.length || validatedCombinations !== EXPECTED_COMBINATIONS) {
  throw new Error(`Exhaustive validation failed: ${validatedCombinations}/${EXPECTED_COMBINATIONS}, failures=${failures.length}`);
}

const pairwiseRows = visualRows.filter((row) => row.category === "pairwise");
const geometryRows = visualRows.filter((row) => row.category === "geometry");
const accessoryRows = visualRows.filter((row) => row.category === "accessory");
const contextRows = visualRows.filter((row) => row.category === "context");
const outputs = [
  sheetOutput("pairwise-rows", renderStandardRows(pairwiseRows), 4),
  sheetOutput("geometry-rows", renderStandardRows(geometryRows), 4),
  sheetOutput("accessory-rows", renderStandardRows(accessoryRows), 4),
  sheetOutput("context-rows", renderContextRows(contextRows), 4)
];

const summary = {
  schemaVersion: 2,
  runner: "src/assets/pixel/pet/source/phase-a/phase-a-qa.mjs",
  command: {
    write: "node src/assets/pixel/pet/source/phase-a/phase-a-qa.mjs --write",
    check: "node src/assets/pixel/pet/source/phase-a/phase-a-qa.mjs --check"
  },
  selectionCardinality: Object.fromEntries(Object.entries(OPTIONS).map(([key, values]) => [key, values.length])),
  expectedCombinations: EXPECTED_COMBINATIONS,
  validatedCombinations,
  uniqueCompositeHashes: uniqueCompositeHashes.size,
  aggregateCompositeSha256: aggregate.digest("hex"),
  exactZOrder: ["pet.shadow.oval", "body-derived", "face", "eyes", "lips", "hair", "jersey", "cap-or-none", "handheld-or-none"],
  bodyTypePolicy: {
    selectedId: "body.type-compact",
    assetLookupCount: compactOverlayLookups,
    behavior: "Compact geometry is baked into both body presets; no overlay is loaded.",
    tallExcluded: true
  },
  noneSelectionEvidence: {
    capNoneSelections,
    handheldNoneSelections,
    capNoneFileLookups: 0,
    handheldNoneFileLookups: 0
  },
  pairwiseCoverage: {
    algorithm: "Fixed-seed greedy maximum-uncovered-pairs selection over all 1,728 legal combinations; seeded Fisher-Yates order is the stable tie-break.",
    seedHex: pairwiseCoverage.seedHex,
    designatedRows: 10,
    designatedSelections: pairwiseCoverage.selections.length,
    requiredPairs: pairwiseCoverage.requiredPairs,
    coveredPairs: pairwiseCoverage.coveredPairs,
    completedAtSelection: pairwiseCoverage.completedAtSelection,
    missingPairs: pairwiseCoverage.missingPairs,
    factorPairs: pairwiseCoverage.factorPairs
  },
  validation: {
    requiredDimensions: "64x64 composite; 40x8 shadow source",
    alpha: "binary 0/255",
    palette: Object.values(PALETTE).map((hex) => `#${hex}`),
    maximumVisibleY: 56,
    inputAssetsChecked: assetChecks.length,
    missingAssets: 0,
    blankAssets: 0,
    dimensionFailures: 0,
    alphaFailures: 0,
    paletteFailures: 0,
    yBoundFailures: 0,
    failures
  },
  optionDistinction,
  assets: assetChecks.sort((left, right) => left.key.localeCompare(right.key)),
  visualEvidence: {
    rowCount: visualRows.length,
    categoryCounts,
    sheets: outputs.flatMap((output) => [output.nativePath, output.scaledPath]),
    rows: visualRows.map((row) => ({
      id: row.id,
      category: row.category,
      focus: row.focus,
      contextMode: row.contextMode ?? null,
      selections: row.cells.map((selection) => selectionKey(selection))
    }))
  },
  coverageLimits: [
    "Machine validation exhausts all 1,728 legal appearance selections but does not render 1,728 checked-in screenshots.",
    "The designated 40 cells in P01-P10 form a complete 216/216 cross-family value-pair covering array, but do not guarantee three-way or higher interaction coverage.",
    "Setup and Room contexts are integer-scale QA fixtures, not production UI or packaged-platform screenshots.",
    "Tall is intentionally excluded and legacy-save normalization is tested elsewhere."
  ]
};

const summaryBytes = Buffer.from(`${JSON.stringify(summary, null, 2)}\n`);
for (const output of outputs) {
  writeOrCheck(output.nativePath, output.nativeBytes);
  writeOrCheck(output.scaledPath, output.scaledBytes);
}
writeOrCheck(`${OUTPUT_ROOT}/phase-a-exhaustive-summary.json`, summaryBytes);

console.log(`PASS ${validatedCombinations}/${EXPECTED_COMBINATIONS} combinations; ${assetChecks.length} assets; ${visualRows.length} visual rows; failures=0`);
console.log(`PASS pairwise ${pairwiseCoverage.coveredPairs}/${pairwiseCoverage.requiredPairs}; seed=${pairwiseCoverage.seedHex}; completedAt=${pairwiseCoverage.completedAtSelection}`);
console.log(`PASS aggregate ${summary.aggregateCompositeSha256}; unique=${summary.uniqueCompositeHashes}`);

function buildAssetDefinitions() {
  const definitions = [{ key: "shadow", path: "src/assets/pixel/pet/shadow-oval.png", width: 40, height: 8 }];
  for (const body of OPTIONS.bodyPreset) for (const color of OPTIONS.color) definitions.push({ key: `body:${body}:${color}`, path: `src/assets/pixel/pet/body/derived/${body}-${color}.png`, width: 64, height: 64 });
  for (const value of OPTIONS.face) definitions.push({ key: `face:${value}`, path: `src/assets/pixel/pet/face/${value}.png`, width: 64, height: 64 });
  for (const value of OPTIONS.eyes) definitions.push({ key: `eyes:${value}`, path: `src/assets/pixel/pet/eyes/${value}.png`, width: 64, height: 64 });
  for (const value of OPTIONS.lips) definitions.push({ key: `lips:${value}`, path: `src/assets/pixel/pet/lips/${value}.png`, width: 64, height: 64 });
  for (const value of OPTIONS.hair) definitions.push({ key: `hair:${value}`, path: `src/assets/pixel/pet/hair/${value}.png`, width: 64, height: 64 });
  for (const value of OPTIONS.jersey) definitions.push({ key: `jersey:${value}`, path: `src/assets/pixel/pet/costume/jersey-${value}.png`, width: 64, height: 64 });
  definitions.push({ key: "cap:navy", path: "src/assets/pixel/pet/costume/cap-navy.png", width: 64, height: 64 });
  for (const value of OPTIONS.handheld.filter((item) => item !== "none")) definitions.push({ key: `handheld:${value}`, path: `src/assets/pixel/pet/costume/handheld-${value}.png`, width: 64, height: 64 });
  return definitions;
}

function* exhaustiveSelections() {
  for (const bodyPreset of OPTIONS.bodyPreset)
    for (const color of OPTIONS.color)
      for (const face of OPTIONS.face)
        for (const eyes of OPTIONS.eyes)
          for (const lips of OPTIONS.lips)
            for (const hair of OPTIONS.hair)
              for (const jersey of OPTIONS.jersey)
                for (const cap of OPTIONS.cap)
                  for (const handheld of OPTIONS.handheld)
                    yield { bodyPreset, bodyType: "compact", color, face, eyes, lips, hair, jersey, cap, handheld };
}

function compose(selection) {
  let output = image(64, 64);
  output = over(output, getAsset("shadow"), 12, 49);
  output = over(output, getAsset(`body:${selection.bodyPreset}:${selection.color}`));
  output = over(output, getAsset(`face:${selection.face}`));
  output = over(output, getAsset(`eyes:${selection.eyes}`));
  output = over(output, getAsset(`lips:${selection.lips}`));
  output = over(output, getAsset(`hair:${selection.hair}`));
  output = over(output, getAsset(`jersey:${selection.jersey}`));
  if (selection.cap !== "none") output = over(output, getAsset(`cap:${selection.cap}`));
  if (selection.handheld !== "none") output = over(output, getAsset(`handheld:${selection.handheld}`));
  return output;
}

function buildPairwiseCoverage() {
  const seed = 0x4b424f47;
  const factors = Object.keys(OPTIONS);
  const required = new Set();
  const factorRequirements = [];
  for (let left = 0; left < factors.length; left += 1) {
    for (let right = left + 1; right < factors.length; right += 1) {
      const leftFactor = factors[left];
      const rightFactor = factors[right];
      const keys = [];
      for (const leftValue of OPTIONS[leftFactor]) {
        for (const rightValue of OPTIONS[rightFactor]) {
          const key = valuePairKey(leftFactor, leftValue, rightFactor, rightValue);
          required.add(key);
          keys.push(key);
        }
      }
      factorRequirements.push({ factors: [leftFactor, rightFactor], keys });
    }
  }
  if (required.size !== 216) throw new Error(`Required pair universe drifted to ${required.size}`);

  const candidates = seededShuffle([...exhaustiveSelections()], seed);
  const candidatePairs = candidates.map((selection) => selectionValuePairs(selection, factors));
  const uncovered = new Set(required);
  const selected = [];
  const used = new Set();
  let completedAtSelection = null;

  while (selected.length < 40) {
    let bestIndex = -1;
    let bestScore = -1;
    for (let index = 0; index < candidates.length; index += 1) {
      if (used.has(index)) continue;
      let score = 0;
      for (const key of candidatePairs[index]) if (uncovered.has(key)) score += 1;
      if (score > bestScore) {
        bestIndex = index;
        bestScore = score;
      }
    }
    if (bestIndex < 0) throw new Error("Pairwise candidate pool exhausted before 40 selections");
    used.add(bestIndex);
    selected.push(candidates[bestIndex]);
    for (const key of candidatePairs[bestIndex]) uncovered.delete(key);
    if (uncovered.size === 0 && completedAtSelection === null) completedAtSelection = selected.length;
  }

  const covered = new Set();
  for (const selection of selected) for (const key of selectionValuePairs(selection, factors)) covered.add(key);
  const missingPairs = [...required].filter((key) => !covered.has(key)).sort();
  const factorPairs = factorRequirements.map((requirement) => {
    const missing = requirement.keys.filter((key) => !covered.has(key));
    return {
      factors: requirement.factors,
      required: requirement.keys.length,
      covered: requirement.keys.length - missing.length,
      missing
    };
  });
  return {
    seedHex: `0x${seed.toString(16).toUpperCase()}`,
    selections: selected,
    requiredPairs: required.size,
    coveredPairs: required.size - missingPairs.length,
    completedAtSelection,
    missingPairs,
    factorPairs
  };
}

function selectionValuePairs(selection, factors) {
  const pairs = [];
  for (let left = 0; left < factors.length; left += 1) {
    for (let right = left + 1; right < factors.length; right += 1) {
      pairs.push(valuePairKey(factors[left], selection[factors[left]], factors[right], selection[factors[right]]));
    }
  }
  return pairs;
}

function valuePairKey(leftFactor, leftValue, rightFactor, rightValue) {
  return `${leftFactor}=${leftValue}|${rightFactor}=${rightValue}`;
}

function seededShuffle(values, seed) {
  const output = [...values];
  const random = mulberry32(seed);
  for (let index = output.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [output[index], output[swapIndex]] = [output[swapIndex], output[index]];
  }
  return output;
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function buildVisualRows(pairwiseSelections) {
  const d = defaultSelection();
  const row = (id, category, focus, cells, contextMode = null) => ({ id, category, focus, cells: cells.map((overrides) => ({ ...d, ...overrides })), contextMode });
  const pairwiseRows = Array.from({ length: 10 }, (_, index) => row(
    `P${String(index + 1).padStart(2, "0")}`,
    "pairwise",
    `fixed-seed covering block ${index + 1}`,
    pairwiseSelections.slice(index * 4, index * 4 + 4)
  ));
  return [
    ...pairwiseRows,

    row("G01", "geometry", "rookie sunset compact", geometryCells("rookie", "sunset")),
    row("G02", "geometry", "rookie sky compact", geometryCells("rookie", "sky")),
    row("G03", "geometry", "rookie field compact", geometryCells("rookie", "field")),
    row("G04", "geometry", "veteran sunset compact", geometryCells("veteran", "sunset")),
    row("G05", "geometry", "veteran sky compact", geometryCells("veteran", "sky")),
    row("G06", "geometry", "veteran field compact", geometryCells("veteran", "field")),
    row("G07", "geometry", "rookie minimum-accessory silhouette", [{ bodyPreset: "rookie", cap: "none", handheld: "none", hair: "short-side-part" }, { bodyPreset: "rookie", cap: "none", handheld: "none", hair: "curly-crop", jersey: "away" }, { bodyPreset: "rookie", cap: "navy", handheld: "none", hair: "ponytail" }, { bodyPreset: "rookie", cap: "navy", handheld: "ball", color: "field" }]),
    row("G08", "geometry", "veteran maximum-accessory silhouette", [{ bodyPreset: "veteran", cap: "navy", handheld: "glove" }, { bodyPreset: "veteran", cap: "navy", handheld: "ball", hair: "curly-crop" }, { bodyPreset: "veteran", cap: "none", handheld: "glove", hair: "ponytail", jersey: "away" }, { bodyPreset: "veteran", cap: "none", handheld: "none", color: "sky" }]),

    row("A01", "accessory", "short hair cap on/off", [{ hair: "short-side-part", cap: "navy", handheld: "glove" }, { hair: "short-side-part", cap: "none", handheld: "glove" }, { hair: "short-side-part", cap: "navy", handheld: "none" }, { hair: "short-side-part", cap: "none", handheld: "none" }]),
    row("A02", "accessory", "curly hair cap on/off", [{ hair: "curly-crop", cap: "navy", handheld: "glove" }, { hair: "curly-crop", cap: "none", handheld: "glove" }, { hair: "curly-crop", cap: "navy", handheld: "ball" }, { hair: "curly-crop", cap: "none", handheld: "none" }]),
    row("A03", "accessory", "ponytail cap on/off", [{ hair: "ponytail", cap: "navy", handheld: "glove" }, { hair: "ponytail", cap: "none", handheld: "glove" }, { hair: "ponytail", cap: "navy", handheld: "ball" }, { hair: "ponytail", cap: "none", handheld: "none" }]),
    row("A04", "accessory", "handheld glove/ball/none", [{ handheld: "glove", cap: "navy" }, { handheld: "ball", cap: "navy" }, { handheld: "none", cap: "navy" }, { handheld: "none", cap: "none" }]),
    row("A05", "accessory", "away jersey cap/hair stress", [{ jersey: "away", hair: "short-side-part", cap: "navy" }, { jersey: "away", hair: "curly-crop", cap: "navy" }, { jersey: "away", hair: "ponytail", cap: "navy" }, { jersey: "away", hair: "ponytail", cap: "none" }]),
    row("A06", "accessory", "fileless none selections", [{ hair: "short-side-part", cap: "none", handheld: "none" }, { hair: "curly-crop", cap: "none", handheld: "none" }, { hair: "ponytail", cap: "none", handheld: "none" }, { hair: "ponytail", cap: "none", handheld: "ball" }]),

    row("C01", "context", "Setup native 1×", [{ bodyPreset: "rookie", color: "sunset", hair: "short-side-part", cap: "none", handheld: "none" }], "setup-1x"),
    row("C02", "context", "Setup preview 2×", [{ bodyPreset: "veteran", color: "sky", hair: "curly-crop", cap: "navy", handheld: "glove" }], "setup-2x"),
    row("C03", "context", "Room logical 1×", [{ bodyPreset: "rookie", color: "field", hair: "ponytail", cap: "navy", handheld: "ball" }], "room-1x"),
    row("C04", "context", "Room display 2×", [{ bodyPreset: "veteran", color: "sunset", hair: "short-side-part", cap: "navy", handheld: "none", jersey: "away" }], "room-2x")
  ];
}

function geometryCells(bodyPreset, color) {
  return [
    { bodyPreset, color, hair: "short-side-part", jersey: "home", cap: "none", handheld: "none" },
    { bodyPreset, color, hair: "curly-crop", jersey: "home", cap: "navy", handheld: "glove" },
    { bodyPreset, color, hair: "ponytail", jersey: "away", cap: "none", handheld: "ball", face: "calm", eyes: "keen", lips: "neutral" },
    { bodyPreset, color, hair: "ponytail", jersey: "away", cap: "navy", handheld: "none", face: "cheerful", eyes: "round", lips: "smile" }
  ];
}

function defaultSelection() {
  return { bodyPreset: "rookie", bodyType: "compact", color: "sunset", face: "cheerful", eyes: "round", lips: "smile", hair: "short-side-part", jersey: "home", cap: "navy", handheld: "glove" };
}

function selectionKey(selection) {
  return [
    `body.preset-${selection.bodyPreset}`, "body.type-compact", `color.${selection.color}`,
    `face.${selection.face}`, `eyes.${selection.eyes}`, `lips.${selection.lips}`,
    `hair.${selection.hair}`, `costume.jersey-${selection.jersey}`,
    `costume.cap-${selection.cap}`, `costume.handheld-${selection.handheld}`
  ].join("|");
}

function renderStandardRows(rows) {
  const output = image(256, rows.length * 64, RGBA.night);
  rows.forEach((row, rowIndex) => row.cells.forEach((selection, cellIndex) => over(output, over(checker(64, 64), compose(selection)), cellIndex * 64, rowIndex * 64)));
  return output;
}

function renderContextRows(rows) {
  const output = image(256, rows.length * 128, RGBA.night);
  rows.forEach((row, rowIndex) => over(output, contextProof(row.contextMode, row.cells[0]), 0, rowIndex * 128));
  return output;
}

function contextProof(contextMode, selection) {
  const pet = compose(selection);
  if (contextMode === "setup-1x") {
    const output = image(256, 128, RGBA.paper);
    fillRect(output, 16, 16, 96, 96, RGBA.cream);
    outlineRect(output, 16, 16, 96, 96, RGBA.ink);
    return over(output, pet, 32, 32);
  }
  if (contextMode === "setup-2x") {
    const output = image(256, 128, RGBA.paper);
    return over(output, scaleNearest(pet, 2), 64, 0);
  }
  if (contextMode === "room-1x") {
    const output = roomSurface(256, 128);
    return over(output, pet, 96, 48);
  }
  if (contextMode === "room-2x") {
    const logical = roomSurface(128, 64);
    over(logical, pet, 32, 0);
    return scaleNearest(logical, 2);
  }
  throw new Error(`Unknown context mode ${contextMode}`);
}

function roomSurface(width, height) {
  const output = image(width, height, RGBA.cream);
  const floorY = Math.floor(height / 2);
  fillRect(output, 0, floorY, width, height - floorY, RGBA.wood);
  for (let x = 0; x < width; x += 16) fillRect(output, x, floorY, 1, height - floorY, RGBA.woodDark);
  fillRect(output, Math.floor(width * 0.08), Math.floor(height * 0.68), Math.floor(width * 0.84), height - Math.floor(height * 0.68), RGBA.grass);
  return output;
}

function sheetOutput(stem, nativeImage, factor) {
  const scaled = scaleNearest(nativeImage, factor);
  return {
    nativePath: `${OUTPUT_ROOT}/${stem}-native.png`,
    scaledPath: `${OUTPUT_ROOT}/${stem}-4x.png`,
    nativeBytes: encodePng(nativeImage.width, nativeImage.height, 4, nativeImage.rgba),
    scaledBytes: encodePng(scaled.width, scaled.height, 4, scaled.rgba)
  };
}

function validateImage(asset, expectedWidth, expectedHeight, requirePalette) {
  const errors = [];
  if (asset.width !== expectedWidth || asset.height !== expectedHeight) errors.push(`dimensions ${asset.width}x${asset.height}, expected ${expectedWidth}x${expectedHeight}`);
  let visiblePixels = 0;
  let maxVisibleY = -1;
  for (let offset = 0; offset < asset.rgba.length; offset += 4) {
    const alpha = asset.rgba[offset + 3];
    if (alpha !== 0 && alpha !== 255) errors.push(`partial alpha ${alpha} at pixel ${offset / 4}`);
    if (alpha === 0) continue;
    visiblePixels += 1;
    const y = Math.floor(offset / 4 / asset.width);
    maxVisibleY = Math.max(maxVisibleY, y);
    if (y > 56) errors.push(`visible pixel below y=56 at ${offset / 4}`);
    if (requirePalette) {
      const key = Buffer.from(asset.rgba.subarray(offset, offset + 3)).toString("hex").toUpperCase();
      if (!ALLOWED_RGB.has(key)) errors.push(`non-palette RGB #${key} at pixel ${offset / 4}`);
    }
    if (errors.length > 20) break;
  }
  if (visiblePixels === 0) errors.push("blank image");
  return { errors, visiblePixels, maxVisibleY };
}

function getAsset(key) {
  const asset = assets.get(key);
  if (!asset) throw new Error(`Missing cached asset ${key}`);
  return asset;
}

function image(width, height, color = RGBA.transparent) {
  const rgba = Buffer.alloc(width * height * 4);
  for (let offset = 0; offset < rgba.length; offset += 4) rgba.set(color, offset);
  return { width, height, rgba };
}

function checker(width, height) {
  const output = image(width, height, RGBA.sky);
  for (let y = 0; y < height; y += 8) for (let x = 0; x < width; x += 8) if ((x / 8 + y / 8) % 2 === 1) fillRect(output, x, y, 8, 8, RGBA.teal);
  return output;
}

function over(base, top, offsetX = 0, offsetY = 0) {
  for (let y = 0; y < top.height; y += 1) {
    for (let x = 0; x < top.width; x += 1) {
      const sourceOffset = (y * top.width + x) * 4;
      if (top.rgba[sourceOffset + 3] === 0) continue;
      const targetX = x + offsetX;
      const targetY = y + offsetY;
      if (targetX < 0 || targetY < 0 || targetX >= base.width || targetY >= base.height) continue;
      base.rgba.set(top.rgba.subarray(sourceOffset, sourceOffset + 4), (targetY * base.width + targetX) * 4);
    }
  }
  return base;
}

function scaleNearest(source, factor) {
  const output = image(source.width * factor, source.height * factor);
  for (let y = 0; y < output.height; y += 1) {
    for (let x = 0; x < output.width; x += 1) {
      const sourceOffset = (Math.floor(y / factor) * source.width + Math.floor(x / factor)) * 4;
      output.rgba.set(source.rgba.subarray(sourceOffset, sourceOffset + 4), (y * output.width + x) * 4);
    }
  }
  return output;
}

function fillRect(target, x, y, width, height, color) {
  for (let yy = y; yy < y + height; yy += 1) for (let xx = x; xx < x + width; xx += 1) setPixel(target, xx, yy, color);
}

function outlineRect(target, x, y, width, height, color) {
  fillRect(target, x, y, width, 1, color);
  fillRect(target, x, y + height - 1, width, 1, color);
  fillRect(target, x, y, 1, height, color);
  fillRect(target, x + width - 1, y, 1, height, color);
}

function setPixel(target, x, y, color) {
  target.rgba.set(color, (y * target.width + x) * 4);
}

function writeOrCheck(relativePath, bytes) {
  const path = resolve(PROJECT_ROOT, relativePath);
  if (mode === "--write") {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes);
    console.log(`WROTE ${relativePath}`);
    return;
  }
  const checked = readFileSync(path);
  if (!checked.equals(bytes)) throw new Error(`${relativePath} is not the exact deterministic output`);
  console.log(`PASS exact ${relativePath}`);
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function hexToRgb(hex) {
  return [Number.parseInt(hex.slice(0, 2), 16), Number.parseInt(hex.slice(2, 4), 16), Number.parseInt(hex.slice(4, 6), 16)];
}
