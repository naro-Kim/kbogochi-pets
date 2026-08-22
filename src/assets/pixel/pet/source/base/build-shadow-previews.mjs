#!/usr/bin/env node

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { decodePng, encodePng } from "./derive-body-palettes.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(SCRIPT_DIR, "../../../../../..");
const mode = process.argv[2];
const COLORS = {
  transparent: [0, 0, 0, 0],
  inkSoft: [0x4a, 0x52, 0x6d, 255],
  night: [0x18, 0x24, 0x3d, 255],
  previewA: [92, 117, 132, 255],
  previewB: [110, 140, 153, 255]
};

if (!new Set(["--write", "--check"]).has(mode)) {
  console.error("Usage: node build-shadow-previews.mjs --write|--check");
  process.exit(2);
}

const shadow = image(40, 8);
const shadowRows = [
  [18, 22], [12, 28], [7, 33], [3, 37], [3, 37], [7, 33], [12, 28], [18, 22]
];
for (let y = 0; y < shadowRows.length; y += 1) {
  const [start, end] = shadowRows[y];
  for (let x = start; x <= end; x += 1) {
    const edge = x === start || x === end || y === 0 || y === shadowRows.length - 1;
    setPixel(shadow, x, y, edge ? COLORS.inkSoft : COLORS.night);
  }
}
if (alphaAt(shadow, 20, 0) !== 255) throw new Error("Shadow must visibly contain manifest anchor (20,0)");
if (alphaAt(shadow, 0, 0) !== 0 || alphaAt(shadow, 39, 7) !== 0) throw new Error("Shadow corners must remain transparent");
writeOrCheck("src/assets/pixel/pet/shadow-oval.png", encodePng(40, 8, 4, shadow.rgba));

const themes = ["sunset", "sky", "field"];
const presets = ["rookie", "veteran"];
const jerseys = ["home", "away"];
for (const preset of presets) {
  for (const jersey of jerseys) {
    const costume = load(`src/assets/pixel/pet/costume/jersey-${jersey}.png`);
    const composites = themes.map((theme) => over(load(`src/assets/pixel/pet/body/derived/${preset}-${theme}.png`), costume));
    for (let left = 0; left < composites.length; left += 1) {
      for (let right = left + 1; right < composites.length; right += 1) {
        const difference = pixelDifferences(composites[left].rgba, composites[right].rgba);
        if (difference < 60) throw new Error(`${preset}/${jersey} ${themes[left]}/${themes[right]} differs at only ${difference} pixels`);
        console.log(`PASS ${preset}/${jersey} ${themes[left]}/${themes[right]}: ${difference} post-jersey palette pixels`);
      }
    }
  }
}

const basePreviewCells = [
  baseComposite("rookie", "sunset", "cheerful", "round", "smile"),
  baseComposite("rookie", "sky", "calm", "keen", "neutral"),
  baseComposite("veteran", "field", "calm", "round", "neutral"),
  baseComposite("veteran", "sunset", "cheerful", "keen", "smile")
];
writePreview("src/assets/pixel/pet/previews/base/appearance-base-composites-4x.png", grid(basePreviewCells, 4), 4);

const contactAssets = [
  { asset: shadow, x: 12, y: 48 },
  { asset: load("src/assets/pixel/pet/body/preset-rookie.png") },
  { asset: load("src/assets/pixel/pet/body/preset-veteran.png") },
  { asset: load("src/assets/pixel/pet/face/cheerful.png") },
  { asset: load("src/assets/pixel/pet/face/calm.png") },
  { asset: load("src/assets/pixel/pet/eyes/round.png") },
  { asset: load("src/assets/pixel/pet/eyes/keen.png") },
  { asset: load("src/assets/pixel/pet/lips/smile.png") },
  { asset: load("src/assets/pixel/pet/lips/neutral.png") }
].map(({ asset, x = 0, y = 0 }) => over(checker(), asset, x, y));
writePreview("src/assets/pixel/pet/previews/base/appearance-base-contact-sheet-4x.png", grid(contactAssets, 5), 4);

const derivativeCells = [];
const jerseyPaletteCells = [];
for (const preset of presets) {
  for (const theme of themes) {
    derivativeCells.push(over(checker(), load(`src/assets/pixel/pet/body/derived/${preset}-${theme}.png`)));
    jerseyPaletteCells.push(fullComposite(preset, theme, preset === "rookie" ? "home" : "away"));
  }
}
writePreview("src/assets/pixel/pet/previews/base/body-palette-derivatives-4x.png", grid(derivativeCells, 3), 4);
writePreview("src/assets/pixel/pet/previews/base/palette-jersey-composed-4x.png", grid(jerseyPaletteCells, 3), 4);

const strips = themes.map((theme) => load(`src/assets/pixel/palettes/color-${theme}.png`));
const stripGrid = image(16, 3);
for (let row = 0; row < strips.length; row += 1) over(stripGrid, strips[row], 0, row);
writePreview("src/assets/pixel/pet/previews/base/palette-remaps-32x.png", stripGrid, 32);

const shadowBackdrop = image(40, 8, COLORS.previewA);
for (let y = 0; y < 8; y += 2) for (let x = 0; x < 40; x += 2) if ((x / 2 + y / 2) % 2 === 1) fillRect(shadowBackdrop, x, y, 2, 2, COLORS.previewB);
writePreview("src/assets/pixel/pet/previews/base/shadow-anchor-preview-16x.png", over(shadowBackdrop, shadow), 16);

console.log(`PASS shadow and palette previews (${mode.slice(2)})`);

function baseComposite(preset, theme, face, eyes, lips) {
  let output = checker();
  output = over(output, shadow, 12, 49);
  output = over(output, load(`src/assets/pixel/pet/body/derived/${preset}-${theme}.png`));
  output = over(output, load(`src/assets/pixel/pet/face/${face}.png`));
  output = over(output, load(`src/assets/pixel/pet/eyes/${eyes}.png`));
  return over(output, load(`src/assets/pixel/pet/lips/${lips}.png`));
}

function fullComposite(preset, theme, jersey) {
  let output = checker();
  output = over(output, shadow, 12, 49);
  output = over(output, load(`src/assets/pixel/pet/body/derived/${preset}-${theme}.png`));
  output = over(output, load("src/assets/pixel/pet/face/cheerful.png"));
  output = over(output, load("src/assets/pixel/pet/eyes/round.png"));
  output = over(output, load("src/assets/pixel/pet/lips/smile.png"));
  output = over(output, load("src/assets/pixel/pet/hair/short-side-part.png"));
  output = over(output, load(`src/assets/pixel/pet/costume/jersey-${jersey}.png`));
  return over(output, load("src/assets/pixel/pet/costume/cap-navy.png"));
}

function checker() {
  const output = image(64, 64, COLORS.previewA);
  for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) if ((x / 8 + y / 8) % 2 === 1) fillRect(output, x, y, 8, 8, COLORS.previewB);
  return output;
}

function grid(cells, columns) {
  const rows = Math.ceil(cells.length / columns);
  const output = image(columns * 64, rows * 64, COLORS.night);
  cells.forEach((cell, index) => over(output, cell, (index % columns) * 64, Math.floor(index / columns) * 64));
  return output;
}

function writePreview(path, source, factor) {
  const scaled = scaleNearest(source, factor);
  writeOrCheck(path, encodePng(scaled.width, scaled.height, 4, scaled.rgba));
}

function writeOrCheck(relativePath, bytes) {
  const path = resolve(PROJECT_ROOT, relativePath);
  if (mode === "--write") {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes);
    console.log(`WROTE ${relativePath}`);
    return;
  }
  if (!readFileSync(path).equals(bytes)) throw new Error(`${relativePath} is not the exact deterministic output`);
  console.log(`PASS exact ${relativePath}`);
}

function load(path) {
  const decoded = decodePng(readFileSync(resolve(PROJECT_ROOT, path)));
  return { width: decoded.width, height: decoded.height, rgba: Buffer.from(decoded.rgba) };
}

function image(width, height, color = COLORS.transparent) {
  const rgba = Buffer.alloc(width * height * 4);
  for (let offset = 0; offset < rgba.length; offset += 4) rgba.set(color, offset);
  return { width, height, rgba };
}

function setPixel(target, x, y, color) {
  target.rgba.set(color, (y * target.width + x) * 4);
}

function fillRect(target, x, y, width, height, color) {
  for (let yy = y; yy < y + height; yy += 1) for (let xx = x; xx < x + width; xx += 1) setPixel(target, xx, yy, color);
}

function alphaAt(target, x, y) {
  return target.rgba[(y * target.width + x) * 4 + 3];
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

function pixelDifferences(a, b) {
  let count = 0;
  for (let offset = 0; offset < a.length; offset += 4) {
    if (a[offset] !== b[offset] || a[offset + 1] !== b[offset + 1] || a[offset + 2] !== b[offset + 2] || a[offset + 3] !== b[offset + 3]) count += 1;
  }
  return count;
}
