import type { ActivityKind, Appearance } from "../domain/types";

import idleFront from "../assets/pixel/character/poses/idle-front.png";
import fallbackSilhouette from "../assets/pixel/character/silhouettes/front-idle.png";
import battingContact from "../assets/pixel/character/actions/batting-contact.png";
import fieldingGroundBall from "../assets/pixel/character/actions/fielding-ground-ball.png";
import pitchingFollowThrough from "../assets/pixel/character/actions/pitching-follow-through.png";
import sleeping from "../assets/pixel/character/actions/sleeping.png";
import sprinting from "../assets/pixel/character/actions/sprinting.png";
import victory from "../assets/pixel/character/actions/victory.png";
import home from "../assets/pixel/character/variants/home.png";
import away from "../assets/pixel/character/variants/away.png";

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
export const CHARACTER_FALLBACK = {
  src: fallbackSilhouette,
  assetId: "pet.fallback-silhouette",
  description: "fallback player silhouette",
  frameSize: 64,
} as const satisfies CharacterSpriteSelection;

const TRAINING_SPRITES: Record<string, string> = {
  "bullpen-pitching": pitchingFollowThrough,
  "tee-batting": battingContact,
  "fungo-drill": fieldingGroundBall,
  conditioning: sprinting,
};

export interface CharacterSpriteSelection {
  src: string;
  assetId: string;
  description: string;
  frameSize: 64 | 96;
}

export const SUPPORTED_BODY_TYPE_ID = "body.type-compact" as const;

export function presentationBodyTypeId(bodyTypeId: string): typeof SUPPORTED_BODY_TYPE_ID {
  if (bodyTypeId === SUPPORTED_BODY_TYPE_ID) return SUPPORTED_BODY_TYPE_ID;
  return SUPPORTED_BODY_TYPE_ID;
}

export function getAppearanceSprite(appearance: Appearance): CharacterSpriteSelection {
  if (appearance.costumeSlots.jersey === "costume.jersey-away") {
    return { src: away, assetId: "variant-away", description: "away uniform", frameSize: 64 };
  }
  if (appearance.costumeSlots.jersey === "costume.jersey-home") {
    return { src: home, assetId: "variant-home", description: "home uniform", frameSize: 64 };
  }
  return { src: idleFront, assetId: "pose-idle-front", description: "default baseball uniform", frameSize: 64 };
}

export function getCharacterSprite({
  appearance,
  activityKind = null,
  definitionId = null,
  result = false,
}: {
  appearance: Appearance;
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
  return getAppearanceSprite(appearance);
}

export const APPEARANCE_COVERAGE_NOTE = "Uniform shown in sprite. Body, color, hair, face, cap, and handheld choices are saved for future modular art.";
