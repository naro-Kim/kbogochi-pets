#!/usr/bin/env node

import { deflateSync, inflateSync } from "node:zlib";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(SCRIPT_DIR, "../../../../../..");
const CONTRACT_PATH = resolve(SCRIPT_DIR, "palette-contract.json");
const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

const contract = JSON.parse(readFileSync(CONTRACT_PATH, "utf8"));
const canonical = new Map();
const tokenRgb = new Map();

for (const entry of contract.canonicalSlots) {
  if (entry.rgb !== null) {
    const rgb = hexToRgb(entry.rgb);
    const key = rgbKey(rgb);
    if (canonical.has(key)) throw new Error(`Duplicate canonical RGB ${entry.rgb}`);
    canonical.set(key, entry.slot);
    tokenRgb.set(entry.token, rgb);
  }
}

if (contract.canonicalSlots.length !== 16 || contract.canonicalSlots[15].rgb !== null) {
  throw new Error("Contract must define source slots 0-14 and a non-source reserved slot 15");
}

export function runPaletteContract(mode) {
  if (!new Set(["--write", "--check"]).has(mode)) {
    throw new Error("Usage: node derive-body-palettes.mjs --write|--check");
  }

  const themeTargets = new Map();
  for (const [themeName, theme] of Object.entries(contract.themes)) {
    if (theme.targetTokens.length !== 16) throw new Error(`${themeName} must define 16 targets`);
    const targets = theme.targetTokens.map((token) => {
      const rgb = tokenRgb.get(token);
      if (!rgb) throw new Error(`${themeName} references unknown token ${token}`);
      return rgb;
    });
    themeTargets.set(themeName, targets);
    const strip = encodePng(16, 1, 3, Buffer.from(targets.flat()));
    writeOrCheck(resolve(PROJECT_ROOT, theme.stripPath), strip, mode);
  }

  const derivativeImages = new Map();
  for (const derivative of contract.derivatives) {
    const source = decodePng(readFileSync(resolve(PROJECT_ROOT, derivative.source)));
    if (source.width !== 64 || source.height !== 64) {
      throw new Error(`${derivative.source} must be exactly 64x64`);
    }
    const targets = themeTargets.get(derivative.theme);
    if (!targets) throw new Error(`Unknown derivative theme ${derivative.theme}`);
    const outputRgba = remap(source.rgba, targets, derivative.source);
    const encoded = encodePng(source.width, source.height, 4, outputRgba);
    const outputPath = resolve(PROJECT_ROOT, derivative.output);
    writeOrCheck(outputPath, encoded, mode);
    derivativeImages.set(derivative.output, outputRgba);
  }

  for (const sourcePath of new Set(contract.derivatives.map((item) => item.source))) {
    const entries = contract.derivatives.filter((item) => item.source === sourcePath);
    for (let left = 0; left < entries.length; left += 1) {
      for (let right = left + 1; right < entries.length; right += 1) {
        const a = derivativeImages.get(entries[left].output);
        const b = derivativeImages.get(entries[right].output);
        const differences = visibleRgbDifferences(a, b);
        if (differences < 20) {
          throw new Error(`${sourcePath} ${entries[left].theme}/${entries[right].theme} differs at only ${differences} visible pixels`);
        }
        console.log(`PASS ${sourcePath} ${entries[left].theme}/${entries[right].theme}: ${differences} visible RGB differences`);
      }
    }
  }

  console.log(`PASS palette contract v${contract.version} (${mode.slice(2)})`);
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  try {
    runPaletteContract(process.argv[2]);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

function remap(sourceRgba, targets, sourcePath) {
  const output = Buffer.alloc(sourceRgba.length);
  for (let offset = 0; offset < sourceRgba.length; offset += 4) {
    const alpha = sourceRgba[offset + 3];
    if (alpha === 0) continue;
    if (alpha !== 255) throw new Error(`${sourcePath} contains partial alpha ${alpha}`);
    const key = rgbKey(sourceRgba.subarray(offset, offset + 3));
    const slot = canonical.get(key);
    if (slot === undefined) throw new Error(`${sourcePath} contains non-canonical RGB #${key}`);
    if (slot === 15) throw new Error(`${sourcePath} illegally resolves to reserved slot 15`);
    const rgb = targets[slot];
    output[offset] = rgb[0];
    output[offset + 1] = rgb[1];
    output[offset + 2] = rgb[2];
    output[offset + 3] = 255;
  }
  return output;
}

function visibleRgbDifferences(a, b) {
  let count = 0;
  for (let offset = 0; offset < a.length; offset += 4) {
    if (a[offset + 3] === 0 && b[offset + 3] === 0) continue;
    if (a[offset] !== b[offset] || a[offset + 1] !== b[offset + 1] || a[offset + 2] !== b[offset + 2]) count += 1;
  }
  return count;
}

function writeOrCheck(path, bytes, mode) {
  if (mode === "--write") {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes);
    console.log(`WROTE ${path.slice(PROJECT_ROOT.length + 1)}`);
    return;
  }
  const checked = readFileSync(path);
  if (!checked.equals(bytes)) throw new Error(`${path.slice(PROJECT_ROOT.length + 1)} is not the exact deterministic output`);
  console.log(`PASS exact ${path.slice(PROJECT_ROOT.length + 1)}`);
}

export function decodePng(bytes) {
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error("Invalid PNG signature");
  let offset = 8;
  let width;
  let height;
  let colorType;
  const idat = [];
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || !new Set([2, 6]).has(data[9]) || data[10] !== 0 || data[11] !== 0 || data[12] !== 0) {
        throw new Error("Only 8-bit non-interlaced RGB/RGBA PNGs are supported");
      }
      colorType = data[9];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
  }
  const channels = colorType === 6 ? 4 : 3;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(idat));
  const decoded = Buffer.alloc(stride * height);
  let sourceOffset = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[sourceOffset++];
    for (let x = 0; x < stride; x += 1) {
      const value = raw[sourceOffset++];
      const left = x >= channels ? decoded[y * stride + x - channels] : 0;
      const up = y > 0 ? decoded[(y - 1) * stride + x] : 0;
      const upperLeft = y > 0 && x >= channels ? decoded[(y - 1) * stride + x - channels] : 0;
      let predictor;
      if (filter === 0) predictor = 0;
      else if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = Math.floor((left + up) / 2);
      else if (filter === 4) predictor = paeth(left, up, upperLeft);
      else throw new Error(`Unsupported PNG filter ${filter}`);
      decoded[y * stride + x] = (value + predictor) & 255;
    }
  }
  const rgba = Buffer.alloc(width * height * 4);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    rgba[pixel * 4] = decoded[pixel * channels];
    rgba[pixel * 4 + 1] = decoded[pixel * channels + 1];
    rgba[pixel * 4 + 2] = decoded[pixel * channels + 2];
    rgba[pixel * 4 + 3] = channels === 4 ? decoded[pixel * channels + 3] : 255;
  }
  return { width, height, rgba };
}

export function encodePng(width, height, channels, data) {
  const colorType = channels === 4 ? 6 : 2;
  const stride = width * channels;
  const scanlines = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) data.copy(scanlines, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  return Buffer.concat([PNG_SIGNATURE, pngChunk("IHDR", ihdr), pngChunk("IDAT", deflateSync(scanlines, { level: 9 })), pngChunk("IEND", Buffer.alloc(0))]);
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  typeBytes.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 8 + data.length);
  return chunk;
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function paeth(left, up, upperLeft) {
  const estimate = left + up - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= upDistance && leftDistance <= upperLeftDistance) return left;
  return upDistance <= upperLeftDistance ? up : upperLeft;
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return [Number.parseInt(clean.slice(0, 2), 16), Number.parseInt(clean.slice(2, 4), 16), Number.parseInt(clean.slice(4, 6), 16)];
}

function rgbKey(rgb) {
  return Buffer.from(rgb).toString("hex").toUpperCase();
}
