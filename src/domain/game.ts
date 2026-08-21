import { DEFAULT_APPEARANCE, PROTOTYPE_BALANCE } from "./catalog";
import { CONDITION_KEYS, PITCHING_KEYS, POSITION_KEYS, type AbilityKey, type ActivityDefinition, type ActivityOutcome, type CompletionReceipt, type DomainResult, type GameState, type OutcomeKey, type Pet, type SaveSnapshot } from "./types";

export const nowUtc = (now = new Date()): string => now.toISOString();
export const emptyGame = (): GameState => ({ pet: null, activeActivity: null, completionReceipts: [] });
export const emptySnapshot = (): SaveSnapshot => ({ schemaVersion: 1, revision: 0, writtenAt: nowUtc(), ledgerFloorRevision: 0, commitLedger: [], game: emptyGame() });

export function normalizeName(value: string): string { return value.normalize("NFC").trim(); }
export function validName(value: string): boolean {
  const name = normalizeName(value);
  const graphemes = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(name)];
  return !/[\p{Cc}\p{Cf}\r\n]/u.test(value) && graphemes.length >= 1 && graphemes.length <= 20 && new TextEncoder().encode(name).length <= 80 && !/[ '-]{2}/.test(name) && /^[\p{L}\p{Nd}]+(?:[ '-][\p{L}\p{Nd}]+)*$/u.test(name);
}
const clone = <T>(value: T): T => structuredClone(value);
const pending = (game: GameState): CompletionReceipt | undefined => game.completionReceipts.filter((receipt) => receipt.acknowledgedAt === null).sort((a, b) => a.resolvedAt.localeCompare(b.resolvedAt) || a.activityId.localeCompare(b.activityId))[0];
export const isReady = (snapshot: SaveSnapshot, now: Date): boolean => Boolean(snapshot.game.activeActivity && now.getTime() >= Date.parse(snapshot.game.activeActivity.completesAt));
export const remainingMs = (snapshot: SaveSnapshot, now: Date): number => Math.max(0, Date.parse(snapshot.game.activeActivity?.completesAt ?? now.toISOString()) - now.getTime());

export function initialPet(name: string, appearance = DEFAULT_APPEARANCE): DomainResult<Pet> {
  if (!validName(name)) return { ok: false, error: "name-invalid" };
  const base = PROTOTYPE_BALANCE.initial;
  return { ok: true, value: { id: `pet-${crypto.randomUUID()}`, name: normalizeName(name), appearance: clone(appearance), conditions: { health: base, mood: base, energy: base }, abilities: { pitching: Object.fromEntries(PITCHING_KEYS.map((key) => [key, base])) as Pet["abilities"]["pitching"], positionPlayer: Object.fromEntries(POSITION_KEYS.map((key) => [key, base])) as Pet["abilities"]["positionPlayer"] } } };
}
export function canMutate(game: GameState): DomainResult<true> {
  const receipt = pending(game);
  return receipt ? { ok: false, error: "completion-receipt-pending" } : { ok: true, value: true };
}
export function startActivity(snapshot: SaveSnapshot, definition: ActivityDefinition, now: Date): DomainResult<GameState> {
  const { game } = snapshot;
  if (!game.pet) return { ok: false, error: "pet-missing" };
  const permitted = canMutate(game); if (!permitted.ok) return permitted;
  if (game.activeActivity) return { ok: false, error: "activity-active" };
  if (game.pet.conditions.health < (definition.minConditions.health ?? 0)) return { ok: false, error: "eligibility-health" };
  if (game.pet.conditions.energy < (definition.minConditions.energy ?? 0)) return { ok: false, error: "eligibility-energy" };
  const next = clone(game); const startedAt = nowUtc(now);
  next.activeActivity = { id: `activity-${crypto.randomUUID()}`, kind: definition.kind, definitionId: definition.id, definitionVersion: definition.definitionVersion, startedAt, completesAt: nowUtc(new Date(now.getTime() + definition.durationMs)), plannedOutcome: clone(definition.outcome) };
  return { ok: true, value: next };
}
function applyOutcome(pet: Pet, requested: ActivityOutcome) {
  const effectiveAbility: Partial<Record<AbilityKey, number>> = {}; const effectiveCondition: Partial<Record<typeof CONDITION_KEYS[number], number>> = {}; const cappedKeys: OutcomeKey[] = [];
  for (const [key, delta] of Object.entries(requested.abilityDeltas) as [AbilityKey, number][]) {
    const track = PITCHING_KEYS.includes(key as never) ? pet.abilities.pitching as Record<AbilityKey, number> : pet.abilities.positionPlayer as Record<AbilityKey, number>;
    const before = track[key]; const after = Math.max(PROTOTYPE_BALANCE.min, Math.min(PROTOTYPE_BALANCE.max, before + delta));
    track[key] = after; effectiveAbility[key] = after - before; if (after - before !== delta) cappedKeys.push(key);
  }
  for (const [key, delta] of Object.entries(requested.conditionDeltas) as [typeof CONDITION_KEYS[number], number][]) {
    const before = pet.conditions[key]; const after = Math.max(PROTOTYPE_BALANCE.min, Math.min(PROTOTYPE_BALANCE.max, before + delta));
    pet.conditions[key] = after; effectiveCondition[key] = after - before; if (after - before !== delta) cappedKeys.push(key);
  }
  return { requested: clone(requested), appliedAbilityDeltas: effectiveAbility, appliedConditionDeltas: effectiveCondition, cappedKeys };
}
export function resolveActivity(snapshot: SaveSnapshot, now: Date): DomainResult<GameState> {
  const game = clone(snapshot.game); const activity = game.activeActivity;
  if (!game.pet) return { ok: false, error: "pet-missing" };
  const permitted = canMutate(game); if (!permitted.ok) return permitted;
  if (!activity) return { ok: false, error: "activity-missing" };
  if (now.getTime() < Date.parse(activity.completesAt)) return { ok: false, error: "activity-not-complete" };
  const receipt: CompletionReceipt = { activityId: activity.id, definitionId: activity.definitionId, resolvedAt: nowUtc(now), outcome: applyOutcome(game.pet, activity.plannedOutcome), acknowledgedAt: null };
  game.activeActivity = null; game.completionReceipts.push(receipt);
  return { ok: true, value: game };
}
export function acknowledgeReceipt(snapshot: SaveSnapshot, activityId: string, now: Date): DomainResult<GameState> {
  const game = clone(snapshot.game); const receipt = game.completionReceipts.find((entry) => entry.activityId === activityId && entry.acknowledgedAt === null);
  if (!receipt) return { ok: false, error: "activity-missing" };
  receipt.acknowledgedAt = nowUtc(now); return { ok: true, value: game };
}
export function applyEat(snapshot: SaveSnapshot): DomainResult<GameState> {
  const game = clone(snapshot.game); if (!game.pet) return { ok: false, error: "pet-missing" };
  const permitted = canMutate(game); if (!permitted.ok) return permitted;
  if (game.activeActivity) return { ok: false, error: "activity-active" };
  applyOutcome(game.pet, { abilityDeltas: {}, conditionDeltas: { health: 5, mood: 3, energy: 8 }, presentationId: "care.eat" }); return { ok: true, value: game };
}
