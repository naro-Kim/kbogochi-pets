import type { ActivityDefinition, Appearance, Conditions } from "./types";

// D-01 is pending product approval. These are deliberately short prototype-only values.
export const PROTOTYPE_BALANCE = { min: 0, max: 100, initial: 60, trainingMs: 30_000, careMs: 20_000 } as const;
export const DEFAULT_APPEARANCE: Appearance = {
  bodyPresetId: "body.preset-rookie", bodyTypeId: "body.type-compact", colorId: "color.sunset",
  hairId: "hair.short-side-part", faceId: "face.cheerful", eyesId: "eyes.round", lipsId: "lips.smile",
  costumeSlots: { jersey: "costume.jersey-home", cap: "costume.cap-navy", handheld: "costume.handheld-glove" }
};
const limits: Partial<Conditions> = { health: 20, energy: 20 };
const outcome = (abilityDeltas: ActivityDefinition["outcome"]["abilityDeltas"], conditionDeltas: ActivityDefinition["outcome"]["conditionDeltas"], presentationId: string) => ({ abilityDeltas, conditionDeltas, presentationId });

export const DRILLS: ActivityDefinition[] = [
  { id: "bullpen-pitching", definitionVersion: 1, kind: "training", category: "Pitching", title: "Bullpen Pitching", description: "A focused mound session — select, then observe.", durationMs: PROTOTYPE_BALANCE.trainingMs, minConditions: limits, outcome: outcome({ velocity: 2, control: 2, movement: 1, pitchingStamina: 1 }, { energy: -8, mood: 1 }, "result.bullpen") },
  { id: "tee-batting", definitionVersion: 1, kind: "training", category: "Batting", title: "Tee Batting", description: "Build a compact swing without a timing mini-game.", durationMs: PROTOTYPE_BALANCE.trainingMs, minConditions: limits, outcome: outcome({ contact: 2, power: 2 }, { energy: -8, mood: 1 }, "result.tee") },
  { id: "fungo-drill", definitionVersion: 1, kind: "training", category: "Fielding", title: "Fungo Drill", description: "Read hops and work every glove angle.", durationMs: PROTOTYPE_BALANCE.trainingMs, minConditions: limits, outcome: outcome({ pitcherFielding: 1, fielding: 2, throwing: 1, speed: 1 }, { energy: -8 }, "result.fungo") },
  { id: "conditioning", definitionVersion: 1, kind: "training", category: "Conditioning", title: "Conditioning", description: "A steady endurance circuit for both sides of the game.", durationMs: PROTOTYPE_BALANCE.trainingMs, minConditions: limits, outcome: outcome({ pitchingStamina: 2, speed: 2 }, { energy: -6, mood: -1 }, "result.conditioning") }
];
export const CARE: Record<"play" | "rest", ActivityDefinition> = {
  play: { id: "care-play", definitionVersion: 1, kind: "play", category: "Care", title: "Play", description: "A timed catch session.", durationMs: PROTOTYPE_BALANCE.careMs, minConditions: {}, outcome: outcome({}, { mood: 8, energy: -3 }, "result.play") },
  rest: { id: "care-rest", definitionVersion: 1, kind: "rest", category: "Care", title: "Rest", description: "A timed recovery break.", durationMs: PROTOTYPE_BALANCE.careMs, minConditions: {}, outcome: outcome({}, { health: 4, energy: 10 }, "result.rest") }
};
export const EAT_OUTCOME = outcome({}, { health: 5, mood: 3, energy: 8 }, "care.eat");
