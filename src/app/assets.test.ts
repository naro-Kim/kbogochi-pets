import { describe, expect, it } from "vitest";
import manifest from "../../docs/design/asset-manifest.json";
import { CARE, DEFAULT_APPEARANCE, DRILLS } from "../domain/catalog";
import type { Appearance } from "../domain/types";
import {
  ACTION_ICONS,
  APPEARANCE_SLOT_IDS,
  BODY_DERIVATIVE_MANIFEST_PATHS,
  CHARACTER_FALLBACK,
  MATERIAL_ASSETS,
  STATIC_LAYER_MANIFEST_PATHS,
  getCharacterSprite,
  normalizeLegacyAppearance,
  presentationBodyTypeId,
  resolveAppearanceComposition,
} from "./assets";

const appearance = (changes: Partial<Appearance> = {}): Appearance => ({
  ...DEFAULT_APPEARANCE,
  ...changes,
  costumeSlots: { ...DEFAULT_APPEARANCE.costumeSlots, ...changes.costumeSlots },
});

const selectableIds = [
  ...APPEARANCE_SLOT_IDS.bodyPresetId,
  ...APPEARANCE_SLOT_IDS.bodyTypeId,
  ...APPEARANCE_SLOT_IDS.colorId,
  ...APPEARANCE_SLOT_IDS.hairId,
  ...APPEARANCE_SLOT_IDS.faceId,
  ...APPEARANCE_SLOT_IDS.eyesId,
  ...APPEARANCE_SLOT_IDS.lipsId,
  ...APPEARANCE_SLOT_IDS.costumeSlots.jersey,
  ...APPEARANCE_SLOT_IDS.costumeSlots.cap,
  ...APPEARANCE_SLOT_IDS.costumeSlots.handheld,
];

describe("manifest-backed appearance mapping", () => {
  it("stays aligned with the accepted manifest slots and exact body derivative lookup", () => {
    expect(APPEARANCE_SLOT_IDS).toEqual(manifest.appearanceSlots);
    expect(BODY_DERIVATIVE_MANIFEST_PATHS).toEqual(manifest.bodyColorDerivativeLookup.byBodyPresetId);
    for (const [assetId, path] of Object.entries(STATIC_LAYER_MANIFEST_PATHS)) {
      expect(manifest.assets.find((asset) => asset.id === assetId)?.path).toBe(path);
    }
    for (const assetId of ["body.type-compact", "costume.cap-none", "costume.handheld-none"]) {
      expect(manifest.assets.find((asset) => asset.id === assetId)).toMatchObject({ path: null, status: "accepted-intentional-no-render" });
    }
  });

  it("resolves all 22 selectable IDs, including the three intentional no-render values", () => {
    expect(selectableIds).toHaveLength(22);
    for (const id of APPEARANCE_SLOT_IDS.bodyPresetId) expect(resolveAppearanceComposition(appearance({ bodyPresetId: id })).ok).toBe(true);
    for (const id of APPEARANCE_SLOT_IDS.bodyTypeId) expect(resolveAppearanceComposition(appearance({ bodyTypeId: id })).ok).toBe(true);
    for (const id of APPEARANCE_SLOT_IDS.colorId) expect(resolveAppearanceComposition(appearance({ colorId: id })).ok).toBe(true);
    for (const id of APPEARANCE_SLOT_IDS.hairId) expect(resolveAppearanceComposition(appearance({ hairId: id })).ok).toBe(true);
    for (const id of APPEARANCE_SLOT_IDS.faceId) expect(resolveAppearanceComposition(appearance({ faceId: id })).ok).toBe(true);
    for (const id of APPEARANCE_SLOT_IDS.eyesId) expect(resolveAppearanceComposition(appearance({ eyesId: id })).ok).toBe(true);
    for (const id of APPEARANCE_SLOT_IDS.lipsId) expect(resolveAppearanceComposition(appearance({ lipsId: id })).ok).toBe(true);
    for (const [slot, ids] of Object.entries(APPEARANCE_SLOT_IDS.costumeSlots)) {
      for (const id of ids) expect(resolveAppearanceComposition(appearance({ costumeSlots: { [slot]: id } }))).toMatchObject({ ok: true });
    }
    const none = resolveAppearanceComposition(appearance({ costumeSlots: { cap: "costume.cap-none", handheld: "costume.handheld-none" } }));
    expect(none.ok && none.layers.map((layer) => layer.slot)).not.toContain("cap");
    expect(none.ok && none.layers.map((layer) => layer.slot)).not.toContain("handheld");
  });

  it("resolves all 1,728 accepted combinations without inferred fallbacks", () => {
    let count = 0; const keys = new Set<string>();
    for (const bodyPresetId of APPEARANCE_SLOT_IDS.bodyPresetId)
      for (const bodyTypeId of APPEARANCE_SLOT_IDS.bodyTypeId)
        for (const colorId of APPEARANCE_SLOT_IDS.colorId)
          for (const hairId of APPEARANCE_SLOT_IDS.hairId)
            for (const faceId of APPEARANCE_SLOT_IDS.faceId)
              for (const eyesId of APPEARANCE_SLOT_IDS.eyesId)
                for (const lipsId of APPEARANCE_SLOT_IDS.lipsId)
                  for (const jersey of APPEARANCE_SLOT_IDS.costumeSlots.jersey)
                    for (const cap of APPEARANCE_SLOT_IDS.costumeSlots.cap)
                      for (const handheld of APPEARANCE_SLOT_IDS.costumeSlots.handheld) {
                        const resolved = resolveAppearanceComposition(appearance({ bodyPresetId, bodyTypeId, colorId, hairId, faceId, eyesId, lipsId, costumeSlots: { jersey, cap, handheld } }));
                        expect(resolved.ok).toBe(true); if (resolved.ok) keys.add(resolved.key); count += 1;
                      }
    expect(count).toBe(1_728);
    expect(keys.size).toBe(1_728);
  });

  it("uses the accepted bottom-to-top order and exact native geometry", () => {
    const resolved = resolveAppearanceComposition(DEFAULT_APPEARANCE); if (!resolved.ok) throw new Error("fixture");
    expect(resolved.layers.map((layer) => layer.slot)).toEqual(["shadow", "body", "face", "eyes", "lips", "hair", "jersey", "cap", "handheld"]);
    expect(resolved.layers.map((layer) => layer.order)).toEqual([30, 40, 50, 51, 52, 53, 60, 61, 62]);
    expect(resolved.layers[0]).toMatchObject({ left: 12, top: 56, width: 40, height: 8 });
    for (const layer of resolved.layers.slice(1)) expect(layer).toMatchObject({ left: 0, top: 0, width: 64, height: 64 });
  });

  it("normalizes only legacy Tall and fails closed for every unknown required family", () => {
    const legacy = appearance({ bodyTypeId: "body.type-tall" });
    const normalized = normalizeLegacyAppearance(legacy);
    expect(normalized.bodyTypeId).toBe("body.type-compact");
    expect(legacy.bodyTypeId).toBe("body.type-tall");
    expect(presentationBodyTypeId("body.type-future")).toBe("body.type-future");
    const invalid = [
      appearance({ bodyPresetId: "body.preset-unknown" }), appearance({ bodyTypeId: "body.type-future" }), appearance({ colorId: "color.unknown" }),
      appearance({ hairId: "hair.unknown" }), appearance({ faceId: "face.unknown" }), appearance({ eyesId: "eyes.unknown" }), appearance({ lipsId: "lips.unknown" }),
      appearance({ costumeSlots: { jersey: "costume.jersey-unknown" } }), appearance({ costumeSlots: { cap: "costume.cap-unknown" } }), appearance({ costumeSlots: { handheld: "costume.handheld-unknown" } }),
    ];
    for (const value of invalid) expect(resolveAppearanceComposition(value)).toMatchObject({ ok: false, diagnosticId: "pet.fallback-silhouette" });
  });

  it("keeps action, care, result, and unknown-training sprites unchanged", () => {
    for (const [definitionId, assetId] of [[DRILLS[0].id, "action-bullpen-pitching"], [DRILLS[1].id, "action-tee-batting"], [DRILLS[2].id, "action-fungo-drill"], [DRILLS[3].id, "action-conditioning"]]) {
      expect(getCharacterSprite({ activityKind: "training", definitionId })).toMatchObject({ assetId, frameSize: 96 });
    }
    expect(getCharacterSprite({ activityKind: CARE.play.kind }).assetId).toBe("action-fielding-ground-ball");
    expect(getCharacterSprite({ activityKind: CARE.rest.kind }).assetId).toBe("action-sleeping");
    expect(getCharacterSprite({ result: true }).assetId).toBe("action-victory");
    expect(getCharacterSprite({ activityKind: "training", definitionId: "future-drill" }).assetId).toBe("action-training-fallback");
  });

  it("publishes the bounded canonical fallback and required interface assets", () => {
    expect(CHARACTER_FALLBACK).toMatchObject({ assetId: "pet.fallback-silhouette", frameSize: 64 });
    expect(Object.keys(ACTION_ICONS)).toEqual(["train", "eat", "play", "rest", "costume"]);
    expect(Object.keys(MATERIAL_ASSETS)).toEqual(["creamPaper", "darkWood", "grassRug", "lockerMetal", "woodFloor", "woodWall"]);
  });
});
