# Appearance Phase A — Exhaustive QA Evidence

## Outcome

Phase A passes its compact-only appearance gate:

- **1,728 / 1,728** legal selections validated.
- **21 / 21** referenced PNG assets exist, are nonblank, have the required
  dimensions, use binary alpha, stay inside the approved refined-character-v2
  vocabulary, and contain no visible pixel below y=56.
- **0 failures** across missing asset, blank asset, dimensions, alpha, palette,
  or y-bound checks.
- **1,728 unique composite hashes** from 1,728 selection keys.
- Compact geometry caused **0 overlay lookups**; it is baked into the selected
  body derivative. Tall is excluded from both iteration and visual evidence.
- `costume.cap-none` appears in 864 selections and
  `costume.handheld-none` appears in 576 selections, with **0 file lookups** for
  either fileless choice.
- The designated 40 cells in P01–P10 cover **216 / 216** required cross-family
  value pairs, with an empty missing-pair list.
- Option-distinction checks compare every alternative in all nine variable
  families and report **zero identical pairs**.

Machine-readable evidence is
`src/assets/pixel/pet/previews/phase-a/phase-a-exhaustive-summary.json`.
The stable aggregate composite SHA-256 is
`030447162d8df36b9c7fc7b4e4f5a7f8384b3a6fe3f8f7b41a6f8ab21c9328f7`.
Generation, refined extraction, palette extension, contact sheets, and the
visual-verdict PASS 92 are recorded in
[Appearance Refined Style v2](./appearance-refined-style-v2.md); the accepted
repaint and regenerated QA evidence are committed in `33b14ae`.

## Deterministic runner

`src/assets/pixel/pet/source/phase-a/phase-a-qa.mjs` is dependency-free Node
tooling. It imports the checked-in PNG decoder/encoder from the accepted base
palette tooling and uses no browser canvas, CSS filters, image library, network,
or platform font.

```sh
node src/assets/pixel/pet/source/phase-a/phase-a-qa.mjs --write
node src/assets/pixel/pet/source/phase-a/phase-a-qa.mjs --check
```

`--write` regenerates the JSON summary and eight PNG sheets. `--check`
regenerates every byte in memory and fails unless all checked-in outputs are
identical.

### Exhaustive iteration

The runner uses this fixed nesting order:

1. body preset: rookie, veteran
2. color: sunset, sky, field
3. face: cheerful, calm
4. eyes: round, keen
5. lips: smile, neutral
6. hair: short-side-part, curly-crop, ponytail
7. jersey: home, away
8. cap: navy, none
9. handheld: glove, ball, none

`body.type-compact` is a constant persisted selection and contributes cardinality
1 without a layer. The product is therefore:

`2 × 3 × 2 × 2 × 2 × 3 × 2 × 2 × 3 = 1,728`.

Tall never enters the option array, asset registry, composition, sample table,
or output JSON.

### Fixed-seed pairwise covering algorithm

The formal universe contains all cross-family value pairs across the ten
selection factors, including compact's cardinality-one pairs: 45 factor pairs
and 216 value pairs total.

The runner enumerates all 1,728 legal selections, applies Fisher–Yates ordering
with fixed seed `0x4B424F47`, then greedily chooses the unused selection covering
the most currently uncovered pairs. Seeded order is the stable tie-break.
Coverage completes at selected case 12; deterministic fillers preserve the
40-cell/10-row visual contract.

Before writing evidence, the runner asserts 40 designated selections, 216
required pairs, 216 covered pairs, zero missing pairs, and complete coverage in
each of the 45 per-factor-pair records. The JSON stores the seed, completion
index, missing-pair array, and all required/covered counts.

### Exact composition order

Each transparent 64×64 composite is drawn in this order:

1. `pet.shadow.oval` at local `(12,49)`
2. precomputed `body/derived/{preset}-{color}.png`
3. face
4. eyes
5. lips
6. hair
7. jersey
8. cap, or no operation for `cap-none`
9. handheld, or no operation for `handheld-none`

Every input is preloaded once and validated before combination iteration. Each
finished composite is then independently checked for nonblank coverage, exact
64×64 dimensions, alpha in `{0,255}`, palette membership, and maximum visible y
of 56. The runner hashes raw RGBA bytes and folds the ordered
`selection-key + hash` sequence into the reported aggregate SHA-256.

The accepted palette is the original 15 UI/environment colors plus eight
character-only refined shades: `#FFDDA6`, `#F5B068`, `#D87945`, `#4C72B1`,
`#25396A`, `#D8C08B`, `#D07B39`, and `#FFFFFF`. These extra shades are scoped to
character assets and review composites.

### Option-distinction evidence

The exhaustive runner holds every other choice constant, changes one family,
and counts changed RGBA pixels. All families have `zeroDifferencePairs: 0`:

| Family | Compared pairs | Minimum changed pixels |
|---|---:|---:|
| Body preset | 864 | 83 |
| Color | 1,152 | 2 |
| Face | 864 | 8 |
| Eyes | 864 | 4 |
| Lips | 864 | 5 |
| Hair | 1,152 | 130 |
| Jersey | 864 | 391 |
| Cap | 864 | 376 |
| Handheld | 1,152 | 148 |

## Visual evidence sheets

Rows contain four 64×64 cells from left to right except context rows, which use
one 256×128 proof fixture. Raster labels are deliberately omitted to preserve
native pixel inspection. This document and the JSON summary are the adjacent row
index; the summary contains every unabbreviated selection key.

| Sheet | Native | Nearest-neighbor 4× | Rows |
|---|---:|---:|---:|
| `pairwise-rows` | 256×640 | 1024×2560 | 10 |
| `geometry-rows` | 256×512 | 1024×2048 | 8 |
| `accessory-rows` | 256×384 | 1024×1536 | 6 |
| `context-rows` | 256×512 | 1024×2048 | 4 |

All files live under `src/assets/pixel/pet/previews/phase-a/` with `-native.png`
and `-4x.png` suffixes.

### Selection-key legend

Key order is `BP / BT / C / F / E / L / H / J / CP / HH`.

| Slot | Codes |
|---|---|
| `BP` body preset | `R` rookie, `V` veteran |
| `BT` body type | `K` compact baked/no-render |
| `C` color | `SU` sunset, `SK` sky, `FI` field |
| `F` face | `CH` cheerful, `CA` calm |
| `E` eyes | `RO` round, `KE` keen |
| `L` lips | `SM` smile, `NE` neutral |
| `H` hair | `SH` short-side-part, `CU` curly-crop, `PO` ponytail |
| `J` jersey | `HM` home, `AW` away |
| `CP` cap | `CN` navy, `C0` none |
| `HH` handheld | `HG` glove, `HB` ball, `H0` none |

The default `D` is `R/K/SU/CH/RO/SM/SH/HM/CN/HG`. Table cells list only
overrides from `D` unless a complete key is shown.

### P01–P10: formal 216-pair covering rows

These are complete keys in `BP/BT/C/F/E/L/H/J/CP/HH` order:

| Row | Cell 1 | Cell 2 | Cell 3 | Cell 4 |
|---|---|---|---|---|
| P01 | R/K/SU/CH/KE/SM/PO/HM/C0/HG | V/K/FI/CA/RO/NE/CU/AW/CN/H0 | R/K/SK/CA/RO/NE/SH/HM/C0/HB | V/K/SK/CH/KE/SM/SH/AW/CN/HB |
| P02 | R/K/FI/CH/KE/SM/CU/HM/C0/H0 | V/K/SU/CA/RO/NE/PO/AW/CN/HG | R/K/SK/CH/KE/NE/PO/AW/C0/H0 | R/K/FI/CA/RO/SM/SH/HM/CN/HG |
| P03 | V/K/FI/CA/KE/SM/PO/HM/C0/HB | V/K/SU/CH/RO/SM/CU/AW/C0/HB | R/K/SU/CH/RO/NE/SH/AW/CN/H0 | V/K/SK/CH/RO/NE/CU/AW/CN/HG |
| P04 | R/K/SU/CH/RO/NE/PO/HM/CN/H0 | V/K/SK/CH/KE/NE/PO/AW/C0/HG | V/K/SU/CH/KE/SM/CU/AW/C0/HG | V/K/FI/CH/RO/SM/SH/AW/C0/HG |
| P05 | R/K/FI/CA/RO/SM/PO/HM/CN/H0 | V/K/SK/CH/RO/SM/CU/AW/C0/H0 | R/K/SU/CH/RO/SM/SH/HM/C0/HB | R/K/SU/CH/RO/NE/PO/AW/CN/HB |
| P06 | R/K/SU/CH/RO/SM/PO/HM/C0/H0 | V/K/FI/CH/RO/SM/CU/AW/C0/H0 | R/K/SU/CA/KE/SM/CU/AW/C0/H0 | R/K/SK/CA/KE/SM/CU/AW/C0/H0 |
| P07 | V/K/SK/CH/RO/SM/PO/HM/C0/HB | R/K/SK/CH/KE/NE/PO/AW/CN/H0 | R/K/FI/CH/RO/SM/PO/AW/CN/HG | V/K/SU/CH/KE/SM/CU/AW/CN/HG |
| P08 | V/K/SU/CA/RO/SM/SH/AW/CN/HB | V/K/SU/CH/RO/SM/PO/HM/C0/HB | V/K/SU/CH/RO/NE/SH/HM/C0/HB | R/K/SK/CA/KE/NE/SH/AW/CN/HB |
| P09 | V/K/SK/CH/RO/SM/SH/HM/CN/HG | R/K/FI/CH/RO/NE/SH/AW/CN/H0 | R/K/SK/CH/KE/NE/PO/HM/CN/HG | V/K/FI/CA/RO/NE/CU/AW/C0/HB |
| P10 | R/K/SU/CA/RO/NE/CU/AW/CN/HG | R/K/SK/CA/RO/NE/PO/HM/C0/HG | R/K/FI/CH/KE/NE/PO/HM/C0/HG | V/K/FI/CA/RO/NE/PO/AW/C0/HB |

P01–P03 complete the 216-pair universe at cell 12. P04–P10 are fixed-seed
fillers retained for the ten-row contract and additional art inspection.

### G01–G08: compact preset/color stress

G01–G06 share four stress patterns:

- `S1`: CH/RO/SM/SH/HM/C0/H0
- `S2`: CH/RO/SM/CU/HM/CN/HG
- `S3`: CA/KE/NE/PO/AW/C0/HB
- `S4`: CH/RO/SM/PO/AW/CN/H0

| Row | Fixed preset/color | Cell 1 | Cell 2 | Cell 3 | Cell 4 |
|---|---|---|---|---|---|
| G01 | R/K/SU | S1 | S2 | S3 | S4 |
| G02 | R/K/SK | S1 | S2 | S3 | S4 |
| G03 | R/K/FI | S1 | S2 | S3 | S4 |
| G04 | V/K/SU | S1 | S2 | S3 | S4 |
| G05 | V/K/SK | S1 | S2 | S3 | S4 |
| G06 | V/K/FI | S1 | S2 | S3 | S4 |
| G07 | rookie minimum-accessory silhouette | CP=C0,HH=H0 | H=CU,J=AW,CP=C0,HH=H0 | H=PO,HH=H0 | C=FI,HH=HB |
| G08 | veteran maximum-accessory silhouette | BP=V | BP=V,H=CU,HH=HB | BP=V,H=PO,J=AW,CP=C0 | BP=V,C=SK,CP=C0,HH=H0 |

The six preset/color rows prove compact proportions are sourced by the bodies,
not an overlay. G07/G08 compare low- and high-occlusion silhouettes.

### A01–A06: hair, cap, handheld, and none stress

| Row | Focus | Cell 1 | Cell 2 | Cell 3 | Cell 4 |
|---|---|---|---|---|---|
| A01 | short hair cap on/off | D | CP=C0 | HH=H0 | CP=C0,HH=H0 |
| A02 | curly cap on/off | H=CU | H=CU,CP=C0 | H=CU,HH=HB | H=CU,CP=C0,HH=H0 |
| A03 | ponytail cap on/off | H=PO | H=PO,CP=C0 | H=PO,HH=HB | H=PO,CP=C0,HH=H0 |
| A04 | glove/ball/none | D | HH=HB | HH=H0 | CP=C0,HH=H0 |
| A05 | away jersey cap/hair | J=AW | H=CU,J=AW | H=PO,J=AW | H=PO,J=AW,CP=C0 |
| A06 | fileless none proof | CP=C0,HH=H0 | H=CU,CP=C0,HH=H0 | H=PO,CP=C0,HH=H0 | H=PO,CP=C0,HH=HB |

A01–A03 are the cap-on hair comparisons. Hair identity remains visible beneath
the cap, including the ponytail silhouette. A06 proves both none choices are
literal no-ops rather than random or missing-image fallbacks.

### C01–C04: Setup and Room scale fixtures

| Row | Fixture | Exact selection |
|---|---|---|
| C01 | Setup native 1× inside a 96×96 preview well | R/K/SU/CH/RO/SM/SH/HM/C0/H0 |
| C02 | Setup preview at exact 2× | V/K/SK/CH/RO/SM/CU/HM/CN/HG |
| C03 | Room logical 1× fixture | R/K/FI/CH/RO/SM/PO/HM/CN/HB |
| C04 | Room display fixture scaled from logical pixels at exact 2× | V/K/SU/CH/RO/SM/SH/AW/CN/H0 |

The fixture surfaces use approved flat palette colors and integer coordinates.
They prove sprite scale and nearest-neighbor behavior, not production screen
layout.

## Visual inspection result

Manual review of all four native sheets and the 4× context sheet found:

- Human face, ears, limbs, and compact proportions remain legible in every row.
- Sunset, sky, and field accents remain distinct beneath both jerseys.
- Face/eyes/lips registration is stable across hair and cap coverage.
- Short, curly, and ponytail identities remain distinguishable with caps on.
- Glove, ball, and fileless handheld-none remain aligned to the right hand.
- Cap-none and handheld-none remove only their declared layer.
- No tall/long geometry appears anywhere.
- Native, Setup 2×, and Room 2× examples retain hard square pixels with no
  smoothing or fractional scale.

The separate refined-layer contact sheet and representative composite sheet
received visual-verdict **PASS 92**. Integrated screen layout is accepted
separately at source/browser level in
[Appearance UI verification](../../testing/appearance-ui-source-browser-verification.md).

## Coverage limits

- The machine lane validates all 1,728 composites but does not check in 1,728
  screenshots. The 28 rows contain 96 standard sample cells plus four context
  fixtures.
- P01–P10 formally cover every two-factor value pair, but make no claim of
  complete three-way or higher interaction coverage.
- Context art is a QA fixture and does not replace browser, packaged Windows, or
  packaged macOS visual testing.
- This lane checks static composition only. Timed effects, animation strips,
  recovery UI, focus semantics, and save normalization are tested elsewhere.
