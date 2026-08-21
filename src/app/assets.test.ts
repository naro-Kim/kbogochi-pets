import { describe, expect, it } from "vitest";
import { CARE, DEFAULT_APPEARANCE, DRILLS } from "../domain/catalog";
import { ACTION_ICONS, CHARACTER_FALLBACK, MATERIAL_ASSETS, getAppearanceSprite, getCharacterSprite, presentationBodyTypeId } from "./assets";

describe("pixel asset mapping", () => {
  it("selects whole-uniform variants deterministically without pretending to compose missing layers", () => {
    const home = getAppearanceSprite(DEFAULT_APPEARANCE);
    const changedModularChoices = {
      ...DEFAULT_APPEARANCE,
      hairId: "hair.ponytail",
      colorId: "color.field",
      costumeSlots: { ...DEFAULT_APPEARANCE.costumeSlots, cap: "costume.cap-none", handheld: "costume.handheld-ball" },
    };
    expect(home.assetId).toBe("variant-home");
    expect(getAppearanceSprite(changedModularChoices)).toEqual(home);
    expect(changedModularChoices.hairId).toBe("hair.ponytail");
    expect(changedModularChoices.costumeSlots.handheld).toBe("costume.handheld-ball");

    const away = getAppearanceSprite({ ...DEFAULT_APPEARANCE, costumeSlots: { ...DEFAULT_APPEARANCE.costumeSlots, jersey: "costume.jersey-away" } });
    expect(away.assetId).toBe("variant-away");
    expect(away.frameSize).toBe(64);
  });

  it.each([
    [DRILLS[0].id, "action-bullpen-pitching"],
    [DRILLS[1].id, "action-tee-batting"],
    [DRILLS[2].id, "action-fungo-drill"],
    [DRILLS[3].id, "action-conditioning"],
  ])("maps training %s to its committed action sprite", (definitionId, assetId) => {
    expect(getCharacterSprite({ appearance: DEFAULT_APPEARANCE, activityKind: "training", definitionId })).toMatchObject({ assetId, frameSize: 96 });
  });

  it("selects stable play, rest, result, and unknown-training fallbacks", () => {
    expect(getCharacterSprite({ appearance: DEFAULT_APPEARANCE, activityKind: CARE.play.kind }).assetId).toBe("action-fielding-ground-ball");
    expect(getCharacterSprite({ appearance: DEFAULT_APPEARANCE, activityKind: CARE.rest.kind }).assetId).toBe("action-sleeping");
    expect(getCharacterSprite({ appearance: DEFAULT_APPEARANCE, result: true }).assetId).toBe("action-victory");
    expect(getCharacterSprite({ appearance: DEFAULT_APPEARANCE, activityKind: "training", definitionId: "future-drill" }).assetId).toBe("action-training-fallback");
  });

  it("normalizes the rejected legacy tall body to the compact presentation without mutating the save value", () => {
    const legacyId = "body.type-tall";
    expect(presentationBodyTypeId(legacyId)).toBe("body.type-compact");
    expect(legacyId).toBe("body.type-tall");
  });

  it("publishes only the canonical bounded silhouette diagnostic for load failures", () => {
    expect(CHARACTER_FALLBACK).toMatchObject({
      assetId: "pet.fallback-silhouette",
      description: "fallback player silhouette",
      frameSize: 64,
    });
    expect(CHARACTER_FALLBACK.assetId).not.toContain("/");
    expect(CHARACTER_FALLBACK.assetId).not.toContain("\\");
  });

  it("publishes every required action icon and room material", () => {
    expect(Object.keys(ACTION_ICONS)).toEqual(["train", "eat", "play", "rest", "costume"]);
    expect(Object.keys(MATERIAL_ASSETS)).toEqual(["creamPaper", "darkWood", "grassRug", "lockerMetal", "woodFloor", "woodWall"]);
    for (const src of [...Object.values(ACTION_ICONS), ...Object.values(MATERIAL_ASSETS)]) expect(src).toMatch(/\.png$/);
  });
});
