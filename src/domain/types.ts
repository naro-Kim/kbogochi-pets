export type ConditionKey = "health" | "mood" | "energy";
export type PitchingKey = "velocity" | "control" | "movement" | "pitcherFielding" | "pitchingStamina";
export type PositionKey = "contact" | "power" | "fielding" | "throwing" | "speed";
export type AbilityKey = PitchingKey | PositionKey;
export type OutcomeKey = AbilityKey | ConditionKey;
export type ActivityKind = "training" | "play" | "rest";
export type TransitionKind = "createPet" | "updateAppearance" | "startActivity" | "resolveActivity" | "acknowledgeCompletion" | "applyImmediateCare";

export interface Appearance {
  bodyPresetId: string; bodyTypeId: string; colorId: string; hairId: string;
  faceId: string; eyesId: string; lipsId: string;
  costumeSlots: Record<string, string | null>;
}
export interface Conditions { health: number; mood: number; energy: number }
export interface Abilities {
  pitching: Record<PitchingKey, number>;
  positionPlayer: Record<PositionKey, number>;
}
export interface Pet { id: string; name: string; appearance: Appearance; conditions: Conditions; abilities: Abilities }
export interface ActivityOutcome {
  abilityDeltas: Partial<Record<AbilityKey, number>>;
  conditionDeltas: Partial<Record<ConditionKey, number>>;
  presentationId: string;
}
export interface TimedActivity {
  id: string; kind: ActivityKind; definitionId: string; definitionVersion: number;
  startedAt: string; completesAt: string; plannedOutcome: ActivityOutcome;
}
export interface AppliedOutcome {
  requested: ActivityOutcome;
  appliedAbilityDeltas: Partial<Record<AbilityKey, number>>;
  appliedConditionDeltas: Partial<Record<ConditionKey, number>>;
  cappedKeys: OutcomeKey[];
}
export interface CompletionReceipt { activityId: string; definitionId: string; resolvedAt: string; outcome: AppliedOutcome; acknowledgedAt: string | null }
export interface GameState { pet: Pet | null; activeActivity: TimedActivity | null; completionReceipts: CompletionReceipt[] }
export interface SaveSnapshot { schemaVersion: 1; revision: number; writtenAt: string; ledgerFloorRevision: number; commitLedger: unknown[]; game: GameState }
export interface ActivityDefinition {
  id: string; definitionVersion: number; kind: ActivityKind; category: string; title: string; description: string;
  durationMs: number; minConditions: Partial<Conditions>; outcome: ActivityOutcome;
}
export type DomainError =
  | "pet-missing" | "name-invalid" | "activity-active" | "activity-missing" | "activity-not-complete"
  | "completion-receipt-pending" | "eligibility-health" | "eligibility-energy" | "save-read-only" | "save-uncertain";
export type DomainResult<T> = { ok: true; value: T } | { ok: false; error: DomainError };

export const CONDITION_KEYS: ConditionKey[] = ["health", "mood", "energy"];
export const PITCHING_KEYS: PitchingKey[] = ["velocity", "control", "movement", "pitcherFielding", "pitchingStamina"];
export const POSITION_KEYS: PositionKey[] = ["contact", "power", "fielding", "throwing", "speed"];
