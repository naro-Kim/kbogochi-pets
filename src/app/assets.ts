import type { ActivityKind, Appearance } from "../domain/types";

import fallbackSilhouette from "../assets/pixel/character/silhouettes/front-idle.png";
import battingContact from "../assets/pixel/character/actions/batting-contact.png";
import fieldingGroundBall from "../assets/pixel/character/actions/fielding-ground-ball.png";
import pitchingFollowThrough from "../assets/pixel/character/actions/pitching-follow-through.png";
import sleeping from "../assets/pixel/character/actions/sleeping.png";
import sprinting from "../assets/pixel/character/actions/sprinting.png";
import victory from "../assets/pixel/character/actions/victory.png";

import petShadow from "../assets/pixel/pet/shadow-oval.png";
import rookieSunset from "../assets/pixel/pet/body/derived/rookie-sunset.png";
import rookieSky from "../assets/pixel/pet/body/derived/rookie-sky.png";
import rookieField from "../assets/pixel/pet/body/derived/rookie-field.png";
import veteranSunset from "../assets/pixel/pet/body/derived/veteran-sunset.png";
import veteranSky from "../assets/pixel/pet/body/derived/veteran-sky.png";
import veteranField from "../assets/pixel/pet/body/derived/veteran-field.png";
import faceCheerful from "../assets/pixel/pet/face/cheerful.png";
import faceCalm from "../assets/pixel/pet/face/calm.png";
import eyesRound from "../assets/pixel/pet/eyes/round.png";
import eyesKeen from "../assets/pixel/pet/eyes/keen.png";
import lipsSmile from "../assets/pixel/pet/lips/smile.png";
import lipsNeutral from "../assets/pixel/pet/lips/neutral.png";
import hairShortSidePart from "../assets/pixel/pet/hair/short-side-part.png";
import hairCurlyCrop from "../assets/pixel/pet/hair/curly-crop.png";
import hairPonytail from "../assets/pixel/pet/hair/ponytail.png";
import jerseyHome from "../assets/pixel/pet/costume/jersey-home.png";
import jerseyAway from "../assets/pixel/pet/costume/jersey-away.png";
import capNavy from "../assets/pixel/pet/costume/cap-navy.png";
import handheldGlove from "../assets/pixel/pet/costume/handheld-glove.png";
import handheldBall from "../assets/pixel/pet/costume/handheld-ball.png";

import train from "../assets/pixel/ui/runtime-16/actions/train.png";
import eat from "../assets/pixel/ui/runtime-16/actions/eat.png";
import play from "../assets/pixel/ui/runtime-16/actions/play.png";
import rest from "../assets/pixel/ui/runtime-16/actions/rest.png";
import costume from "../assets/pixel/ui/runtime-16/actions/costume.png";
import health from "../assets/pixel/ui/runtime-16/status/health.png";
import mood from "../assets/pixel/ui/runtime-16/status/mood.png";
import energy from "../assets/pixel/ui/runtime-16/status/energy.png";
import pitching from "../assets/pixel/ui/runtime-16/ability/pitching.png";
import position from "../assets/pixel/ui/runtime-16/ability/position.png";
import activeClock from "../assets/pixel/ui/runtime-16/state/active-clock.png";
import recovery from "../assets/pixel/ui/runtime-16/state/recovery.png";
import resultReady from "../assets/pixel/ui/runtime-16/state/result-ready.png";
import warning from "../assets/pixel/ui/runtime-16/state/warning.png";
import baseball from "../assets/pixel/ui/decor/baseball.png";
import bat from "../assets/pixel/ui/decor/bat.png";
import cap from "../assets/pixel/ui/decor/cap.png";
import duffel from "../assets/pixel/ui/decor/duffel.png";
import glove from "../assets/pixel/ui/decor/glove.png";
import lineupClipboard from "../assets/pixel/ui/decor/lineup-clipboard.png";
import pennant from "../assets/pixel/ui/decor/pennant.png";
import plant from "../assets/pixel/ui/decor/plant.png";
import trophy from "../assets/pixel/ui/decor/trophy.png";

import creamPaper from "../assets/pixel/materials/cream-paper.png";
import darkWood from "../assets/pixel/materials/dark-wood.png";
import grassRug from "../assets/pixel/materials/grass-rug.png";
import lockerMetal from "../assets/pixel/materials/locker-metal.png";
import woodFloor from "../assets/pixel/materials/wood-floor.png";
import woodWall from "../assets/pixel/materials/wood-wall.png";

export const ACTION_ICONS = { train, eat, play, rest, costume } as const;
export const CONDITION_ICONS = { health, mood, energy } as const;
export const ABILITY_ICONS = { pitching, position } as const;
export const STATE_ICONS = { activeClock, recovery, resultReady, warning } as const;
export const DECOR_ICONS = { baseball, bat, cap, duffel, glove, lineupClipboard, pennant, plant, trophy } as const;
export const MATERIAL_ASSETS = { creamPaper, darkWood, grassRug, lockerMetal, woodFloor, woodWall } as const;

export interface CharacterSpriteSelection {
  src: string;
  assetId: string;
  description: string;
  frameSize: 64 | 96;
}

export const CHARACTER_FALLBACK = {
  src: fallbackSilhouette,
  assetId: "pet.fallback-silhouette",
  description: "fallback player silhouette",
  frameSize: 64,
} as const satisfies CharacterSpriteSelection;

export const SUPPORTED_BODY_TYPE_ID = "body.type-compact" as const;
export const LEGACY_BODY_TYPE_ID = "body.type-tall" as const;

export const APPEARANCE_SLOT_IDS = {
  bodyPresetId: ["body.preset-rookie", "body.preset-veteran"],
  bodyTypeId: [SUPPORTED_BODY_TYPE_ID],
  colorId: ["color.sunset", "color.sky", "color.field"],
  hairId: ["hair.short-side-part", "hair.curly-crop", "hair.ponytail"],
  faceId: ["face.cheerful", "face.calm"],
  eyesId: ["eyes.round", "eyes.keen"],
  lipsId: ["lips.smile", "lips.neutral"],
  costumeSlots: {
    jersey: ["costume.jersey-home", "costume.jersey-away"],
    cap: ["costume.cap-navy", "costume.cap-none"],
    handheld: ["costume.handheld-glove", "costume.handheld-ball", "costume.handheld-none"],
  },
} as const;

export const BODY_DERIVATIVE_MANIFEST_PATHS = {
  "body.preset-rookie": {
    "color.sunset": "src/assets/pixel/pet/body/derived/rookie-sunset.png",
    "color.sky": "src/assets/pixel/pet/body/derived/rookie-sky.png",
    "color.field": "src/assets/pixel/pet/body/derived/rookie-field.png",
  },
  "body.preset-veteran": {
    "color.sunset": "src/assets/pixel/pet/body/derived/veteran-sunset.png",
    "color.sky": "src/assets/pixel/pet/body/derived/veteran-sky.png",
    "color.field": "src/assets/pixel/pet/body/derived/veteran-field.png",
  },
} as const;

export const STATIC_LAYER_MANIFEST_PATHS = {
  "pet.shadow.oval": "src/assets/pixel/pet/shadow-oval.png",
  "face.cheerful": "src/assets/pixel/pet/face/cheerful.png",
  "face.calm": "src/assets/pixel/pet/face/calm.png",
  "eyes.round": "src/assets/pixel/pet/eyes/round.png",
  "eyes.keen": "src/assets/pixel/pet/eyes/keen.png",
  "lips.smile": "src/assets/pixel/pet/lips/smile.png",
  "lips.neutral": "src/assets/pixel/pet/lips/neutral.png",
  "hair.short-side-part": "src/assets/pixel/pet/hair/short-side-part.png",
  "hair.curly-crop": "src/assets/pixel/pet/hair/curly-crop.png",
  "hair.ponytail": "src/assets/pixel/pet/hair/ponytail.png",
  "costume.jersey-home": "src/assets/pixel/pet/costume/jersey-home.png",
  "costume.jersey-away": "src/assets/pixel/pet/costume/jersey-away.png",
  "costume.cap-navy": "src/assets/pixel/pet/costume/cap-navy.png",
  "costume.handheld-glove": "src/assets/pixel/pet/costume/handheld-glove.png",
  "costume.handheld-ball": "src/assets/pixel/pet/costume/handheld-ball.png",
} as const;

const BODY_DERIVATIVES: Record<string, Record<string, string>> = {
  "body.preset-rookie": { "color.sunset": rookieSunset, "color.sky": rookieSky, "color.field": rookieField },
  "body.preset-veteran": { "color.sunset": veteranSunset, "color.sky": veteranSky, "color.field": veteranField },
};
const FACE_LAYERS: Record<string, string> = { "face.cheerful": faceCheerful, "face.calm": faceCalm };
const EYE_LAYERS: Record<string, string> = { "eyes.round": eyesRound, "eyes.keen": eyesKeen };
const LIP_LAYERS: Record<string, string> = { "lips.smile": lipsSmile, "lips.neutral": lipsNeutral };
const HAIR_LAYERS: Record<string, string> = { "hair.short-side-part": hairShortSidePart, "hair.curly-crop": hairCurlyCrop, "hair.ponytail": hairPonytail };
const JERSEY_LAYERS: Record<string, string> = { "costume.jersey-home": jerseyHome, "costume.jersey-away": jerseyAway };
const CAP_LAYERS: Record<string, string> = { "costume.cap-navy": capNavy };
const HANDHELD_LAYERS: Record<string, string> = { "costume.handheld-glove": handheldGlove, "costume.handheld-ball": handheldBall };

export interface AppearanceLayer {
  assetId: string;
  src: string;
  slot: "shadow" | "body" | "face" | "eyes" | "lips" | "hair" | "jersey" | "cap" | "handheld";
  order: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

export type AppearanceResolution =
  | { ok: true; key: string; appearance: Appearance; normalizedLegacyTall: boolean; layers: AppearanceLayer[] }
  | { ok: false; key: string; diagnosticId: typeof CHARACTER_FALLBACK.assetId; invalidSlot: string };

export function normalizeLegacyAppearance(appearance: Appearance): Appearance {
  if (appearance.bodyTypeId !== LEGACY_BODY_TYPE_ID) return appearance;
  return { ...appearance, bodyTypeId: SUPPORTED_BODY_TYPE_ID };
}

export function presentationBodyTypeId(bodyTypeId: string): string {
  return bodyTypeId === LEGACY_BODY_TYPE_ID ? SUPPORTED_BODY_TYPE_ID : bodyTypeId;
}

const fullLayer = (assetId: string, src: string, slot: AppearanceLayer["slot"], order: number): AppearanceLayer => ({ assetId, src, slot, order, left: 0, top: 0, width: 64, height: 64 });

export function resolveAppearanceComposition(input: Appearance): AppearanceResolution {
  const appearance = normalizeLegacyAppearance(input);
  const keyParts = [appearance.bodyPresetId, appearance.bodyTypeId, appearance.colorId, appearance.faceId, appearance.eyesId, appearance.lipsId, appearance.hairId, appearance.costumeSlots.jersey ?? "", appearance.costumeSlots.cap ?? "", appearance.costumeSlots.handheld ?? ""];
  const fail = (invalidSlot: string): AppearanceResolution => ({ ok: false, key: `invalid:${invalidSlot}`, diagnosticId: CHARACTER_FALLBACK.assetId, invalidSlot });
  if (appearance.bodyTypeId !== SUPPORTED_BODY_TYPE_ID) return fail("bodyTypeId");
  const body = BODY_DERIVATIVES[appearance.bodyPresetId]?.[appearance.colorId];
  if (!body) return fail(BODY_DERIVATIVES[appearance.bodyPresetId] ? "colorId" : "bodyPresetId");
  const face = FACE_LAYERS[appearance.faceId]; if (!face) return fail("faceId");
  const eyes = EYE_LAYERS[appearance.eyesId]; if (!eyes) return fail("eyesId");
  const lips = LIP_LAYERS[appearance.lipsId]; if (!lips) return fail("lipsId");
  const hair = HAIR_LAYERS[appearance.hairId]; if (!hair) return fail("hairId");
  const jerseyId = appearance.costumeSlots.jersey; const jersey = jerseyId ? JERSEY_LAYERS[jerseyId] : undefined; if (!jersey || !jerseyId) return fail("costumeSlots.jersey");
  const capId = appearance.costumeSlots.cap; const cap = capId === "costume.cap-none" ? null : capId ? CAP_LAYERS[capId] : undefined; if (cap === undefined) return fail("costumeSlots.cap");
  const handheldId = appearance.costumeSlots.handheld; const handheld = handheldId === "costume.handheld-none" ? null : handheldId ? HANDHELD_LAYERS[handheldId] : undefined; if (handheld === undefined) return fail("costumeSlots.handheld");
  const layers: AppearanceLayer[] = [
    { assetId: "pet.shadow.oval", src: petShadow, slot: "shadow", order: 30, left: 12, top: 56, width: 40, height: 8 },
    fullLayer(appearance.bodyPresetId, body, "body", 40),
    fullLayer(appearance.faceId, face, "face", 50),
    fullLayer(appearance.eyesId, eyes, "eyes", 51),
    fullLayer(appearance.lipsId, lips, "lips", 52),
    fullLayer(appearance.hairId, hair, "hair", 53),
    fullLayer(jerseyId, jersey, "jersey", 60),
  ];
  if (cap && capId) layers.push(fullLayer(capId, cap, "cap", 61));
  if (handheld && handheldId) layers.push(fullLayer(handheldId, handheld, "handheld", 62));
  return { ok: true, key: keyParts.join("|"), appearance, normalizedLegacyTall: input.bodyTypeId === LEGACY_BODY_TYPE_ID, layers };
}

const TRAINING_SPRITES: Record<string, string> = {
  "bullpen-pitching": pitchingFollowThrough,
  "tee-batting": battingContact,
  "fungo-drill": fieldingGroundBall,
  conditioning: sprinting,
};

export function getCharacterSprite({
  activityKind = null,
  definitionId = null,
  result = false,
}: {
  activityKind?: ActivityKind | null;
  definitionId?: string | null;
  result?: boolean;
}): CharacterSpriteSelection {
  if (result) return { src: victory, assetId: "action-victory", description: "celebrating a completed activity", frameSize: 96 };
  if (activityKind === "rest") return { src: sleeping, assetId: "action-sleeping", description: "resting", frameSize: 96 };
  if (activityKind === "play") return { src: fieldingGroundBall, assetId: "action-fielding-ground-ball", description: "playing catch", frameSize: 96 };
  if (activityKind === "training") {
    const src = (definitionId && TRAINING_SPRITES[definitionId]) || sprinting;
    const assetId = definitionId && TRAINING_SPRITES[definitionId] ? `action-${definitionId}` : "action-training-fallback";
    return { src, assetId, description: definitionId ? `training: ${definitionId}` : "training", frameSize: 96 };
  }
  return CHARACTER_FALLBACK;
}
