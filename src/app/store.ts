import { create } from "zustand";
import { acknowledgeReceipt, applyEat, initialPet, resolveActivity, startActivity } from "../domain/game";
import type { ActivityDefinition, Appearance, DomainError, GameState, SaveSnapshot, TransitionKind } from "../domain/types";
import { createAdapter, type CommitResult, type NativeAdapter, type StructuralPrecondition } from "../platform/adapter";
import { normalizeLegacyAppearance } from "./assets";

type View = "booting" | "setup" | "room" | "recovery";
export type RecoveryState =
  | { tag: "corrupt"; messageId: string }
  | { tag: "incompatibleNewer"; messageId: string }
  | { tag: "ioError"; messageId: string; retryable: boolean }
  | { tag: "writerOwnershipUnavailable"; messageId: string; mode: "readOnly" | "fatal" }
  | { tag: "uncertainImmediate"; messageId: string; action: "eat" | "appearance" };
type IntentAction =
  | { tag: "createPet" }
  | { tag: "start"; definition: ActivityDefinition }
  | { tag: "resolve" }
  | { tag: "eat" }
  | { tag: "acknowledge"; activityId: string }
  | { tag: "appearance"; appearance: Appearance };
type DurablePostcondition =
  | { tag: "pet"; petId: string }
  | { tag: "activeActivity"; activityId: string }
  | { tag: "receipt"; activityId: string }
  | { tag: "acknowledged"; activityId: string }
  | { tag: "unsafeImmediate" };
export interface PendingTransition {
  transitionId: string; baseRevision: number; kind: TransitionKind; precondition: StructuralPrecondition; proposedGame: GameState;
  postcondition: DurablePostcondition; action: IntentAction;
}
interface AppStore {
  adapter: NativeAdapter; view: View; snapshot: SaveSnapshot | null; error: string | null; readOnly: boolean; busy: boolean;
  recovery: RecoveryState | null; recoveredNotice: string | null; pendingTransition: PendingTransition | null;
  bootstrap(): Promise<void>; createPet(name: string, appearance: Appearance): Promise<DomainError | null>;
  start(definition: ActivityDefinition): Promise<DomainError | null>; resolve(): Promise<DomainError | null>; eat(): Promise<DomainError | null>;
  acknowledge(activityId: string): Promise<DomainError | null>; updateAppearance(appearance: Appearance): Promise<DomainError | null>;
  refreshRecovery(): Promise<void>; reset(): Promise<void>;
}
const id = () => `transition-${crypto.randomUUID()}`;
const clock = () => new Date();
const empty = (): SaveSnapshot => ({ schemaVersion: 1, revision: 0, writtenAt: new Date().toISOString(), ledgerFloorRevision: 0, commitLedger: [], game: { pet: null, activeActivity: null, completionReceipts: [] } });
function precondition(kind: TransitionKind, current: SaveSnapshot, proposed: GameState): StructuralPrecondition {
  const pending = current.game.completionReceipts.find((receipt) => receipt.acknowledgedAt === null)?.activityId ?? null;
  return {
    petId: current.game.pet?.id ?? null,
    activeActivityId: kind === "startActivity" ? proposed.activeActivity?.id ?? null : current.game.activeActivity?.id ?? null,
    receiptActivityId: kind === "resolveActivity" ? proposed.completionReceipts.find((receipt) => receipt.acknowledgedAt === null)?.activityId ?? null : pending
  };
}
function postcondition(kind: TransitionKind, game: GameState, action: IntentAction): DurablePostcondition {
  if (kind === "createPet") return { tag: "pet", petId: game.pet!.id };
  if (kind === "startActivity") return { tag: "activeActivity", activityId: game.activeActivity!.id };
  if (kind === "resolveActivity") return { tag: "receipt", activityId: game.completionReceipts.find((receipt) => receipt.acknowledgedAt === null)!.activityId };
  if (kind === "acknowledgeCompletion" && action.tag === "acknowledge") return { tag: "acknowledged", activityId: action.activityId };
  return { tag: "unsafeImmediate" };
}
function isDurablyApplied(snapshot: SaveSnapshot, condition: DurablePostcondition): boolean {
  switch (condition.tag) {
    case "pet": return snapshot.game.pet?.id === condition.petId;
    case "activeActivity": return snapshot.game.activeActivity?.id === condition.activityId;
    case "receipt": return snapshot.game.completionReceipts.some((receipt) => receipt.activityId === condition.activityId);
    case "acknowledged": return snapshot.game.completionReceipts.some((receipt) => receipt.activityId === condition.activityId && receipt.acknowledgedAt !== null);
    case "unsafeImmediate": return false;
  }
}
function failure(result: CommitResult): DomainError {
  if (result.tag === "preconditionFailed" && result.reason === "completion-receipt-pending") return "completion-receipt-pending";
  if (result.tag === "preconditionFailed" && result.reason === "activity-active") return "activity-active";
  return result.tag === "retryHorizonExceeded" || result.tag === "transportError" ? "save-uncertain" : "save-read-only";
}

export const useAppStore = create<AppStore>((set, get) => {
  const makeIntent = (kind: TransitionKind, base: SaveSnapshot, proposedGame: GameState, action: IntentAction): PendingTransition => {
    let normalizedGame: GameState = proposedGame;
    if (proposedGame.pet) {
      const normalizedAppearance = normalizeLegacyAppearance(proposedGame.pet.appearance);
      if (normalizedAppearance !== proposedGame.pet.appearance) normalizedGame = { ...proposedGame, pet: { ...proposedGame.pet, appearance: normalizedAppearance } };
    }
    const normalizedAction = action.tag === "appearance"
      ? { ...action, appearance: normalizeLegacyAppearance(action.appearance) }
      : action;
    return {
      transitionId: id(), baseRevision: base.revision, kind, precondition: precondition(kind, base, normalizedGame), proposedGame: normalizedGame, postcondition: postcondition(kind, normalizedGame, normalizedAction), action: normalizedAction
    };
  };
  const reEvaluate = (intent: PendingTransition, snapshot: SaveSnapshot): DomainError | GameState => {
    switch (intent.action.tag) {
      case "createPet": return snapshot.game.pet ? "pet-missing" : { ...snapshot.game, pet: intent.proposedGame.pet };
      case "start": { const candidate = startActivity(snapshot, intent.action.definition, clock()); return candidate.ok ? candidate.value : candidate.error; }
      case "resolve": { const candidate = resolveActivity(snapshot, clock()); return candidate.ok ? candidate.value : candidate.error; }
      case "eat": { const candidate = applyEat(snapshot); return candidate.ok ? candidate.value : candidate.error; }
      case "acknowledge": { const candidate = acknowledgeReceipt(snapshot, intent.action.activityId, clock()); return candidate.ok ? candidate.value : candidate.error; }
      case "appearance":
        if (!snapshot.game.pet) return "pet-missing";
        if (snapshot.game.completionReceipts.some((receipt) => receipt.acknowledgedAt === null)) return "completion-receipt-pending";
        return { ...snapshot.game, pet: { ...snapshot.game.pet, appearance: intent.action.appearance } };
    }
  };
  const runIntent = async (intent: PendingTransition, conflictRetries = 0): Promise<DomainError | null> => {
    set({ pendingTransition: intent, busy: true, error: null });
    let result: CommitResult;
    try {
      result = await get().adapter.commit(intent.kind, intent.baseRevision, intent.precondition, intent.proposedGame, intent.transitionId);
    } catch {
      result = { tag: "transportError", messageId: "native.commit-unavailable" };
    } finally {
      set({ busy: false });
    }
    if (result.tag === "transportError" || (result.tag === "ioError" && result.retryable === true)) {
      set({ error: result.messageId });
      return "save-uncertain";
    }
    if (result.tag === "committed" || result.tag === "alreadyCommitted") {
      set({ pendingTransition: null, snapshot: result.snapshot, view: result.snapshot.game.pet ? "room" : "setup", error: null });
      return null;
    }
    if (result.tag === "retryHorizonExceeded") {
      const applied = isDurablyApplied(result.snapshot, intent.postcondition);
      const uncertainImmediate = !applied && intent.postcondition.tag === "unsafeImmediate" && (intent.action.tag === "eat" || intent.action.tag === "appearance")
        ? { tag: "uncertainImmediate" as const, messageId: "save.retry-horizon-uncertain", action: intent.action.tag }
        : null;
      set({ pendingTransition: null, snapshot: result.snapshot, view: uncertainImmediate ? "recovery" : result.snapshot.game.pet ? "room" : "setup", recovery: uncertainImmediate, error: applied ? null : "save.retry-horizon-uncertain" });
      return applied ? null : "save-uncertain";
    }
    if (result.tag === "revisionConflict") {
      set({ pendingTransition: null, snapshot: result.snapshot, view: result.snapshot.game.pet ? "room" : "setup" });
      if (isDurablyApplied(result.snapshot, intent.postcondition)) return null;
      if (conflictRetries >= 1) { set({ error: "save.revision-conflict" }); return "save-read-only"; }
      const next = reEvaluate(intent, result.snapshot);
      if (typeof next === "string") { set({ error: next }); return next; }
      return runIntent(makeIntent(intent.kind, result.snapshot, next, intent.action), conflictRetries + 1);
    }
    if ("snapshot" in result) set({ snapshot: result.snapshot, view: result.snapshot.game.pet ? "room" : "setup" });
    if (result.tag === "writerOwnershipUnavailable") {
      set({ view: "recovery", readOnly: result.mode === "readOnly", recovery: { tag: "writerOwnershipUnavailable", messageId: result.messageId, mode: result.mode } });
    }
    set({ pendingTransition: null, error: result.tag === "preconditionFailed" ? result.reason : result.messageId });
    return failure(result);
  };
  const begin = (kind: TransitionKind, base: SaveSnapshot, proposedGame: GameState, action: IntentAction) => runIntent(makeIntent(kind, base, proposedGame, action));
  const retryPending = () => get().pendingTransition ? runIntent(get().pendingTransition!) : null;
  const mutationBlocked = () => get().recovery?.tag === "uncertainImmediate";
  return {
    adapter: createAdapter(), view: "booting", snapshot: null, error: null, readOnly: false, busy: false, recovery: null, recoveredNotice: null, pendingTransition: null,
    async bootstrap() {
      if (get().recovery?.tag === "uncertainImmediate") { await get().refreshRecovery(); return; }
      set({ busy: true, error: null });
      let result;
      try { result = await get().adapter.load(); } catch { result = { tag: "ioError" as const, messageId: "native.load-unavailable", retryable: true }; }
      if (result.tag === "missing") { set({ view: "setup", snapshot: null, recovery: null, readOnly: false, busy: false }); return; }
      if (result.tag === "ready" || result.tag === "recovered") {
        set({ view: "room", snapshot: result.snapshot, recovery: null, readOnly: false, busy: false, recoveredNotice: result.tag === "recovered" ? result.messageId ?? "save.recovered" : null });
        if (result.snapshot.game.activeActivity && Date.now() >= Date.parse(result.snapshot.game.activeActivity.completesAt)) await get().resolve();
        return;
      }
      let recovery: RecoveryState;
      if (result.tag === "corrupt") recovery = { tag: "corrupt", messageId: result.messageId ?? result.tag };
      else if (result.tag === "incompatibleNewer") recovery = { tag: "incompatibleNewer", messageId: result.messageId ?? result.tag };
      else if (result.tag === "writerOwnershipUnavailable") recovery = { tag: "writerOwnershipUnavailable", messageId: result.messageId ?? result.tag, mode: result.mode ?? "fatal" };
      else recovery = { tag: "ioError", messageId: result.messageId ?? result.tag, retryable: ("retryable" in result ? result.retryable : undefined) ?? true };
      set({ view: "recovery", snapshot: null, busy: false, error: recovery.messageId, readOnly: recovery.tag === "writerOwnershipUnavailable" && recovery.mode === "readOnly", recovery });
    },
    async createPet(name, appearance) {
      if (mutationBlocked()) return "save-uncertain";
      const retry = retryPending(); if (retry) return retry;
      const candidate = initialPet(name, appearance); if (!candidate.ok) return candidate.error;
      const base = get().snapshot ?? empty(); return begin("createPet", base, { ...base.game, pet: candidate.value }, { tag: "createPet" });
    },
    async start(definition) {
      if (mutationBlocked()) return "save-uncertain";
      const retry = retryPending(); if (retry) return retry;
      const snapshot = get().snapshot; if (!snapshot) return "pet-missing";
      const candidate = startActivity(snapshot, definition, clock()); return candidate.ok ? begin("startActivity", snapshot, candidate.value, { tag: "start", definition }) : candidate.error;
    },
    async resolve() {
      if (mutationBlocked()) return "save-uncertain";
      const retry = retryPending(); if (retry) return retry;
      const snapshot = get().snapshot; if (!snapshot) return "pet-missing";
      const candidate = resolveActivity(snapshot, clock()); return candidate.ok ? begin("resolveActivity", snapshot, candidate.value, { tag: "resolve" }) : candidate.error;
    },
    async eat() {
      if (mutationBlocked()) return "save-uncertain";
      const retry = retryPending(); if (retry) return retry;
      const snapshot = get().snapshot; if (!snapshot) return "pet-missing";
      const candidate = applyEat(snapshot); return candidate.ok ? begin("applyImmediateCare", snapshot, candidate.value, { tag: "eat" }) : candidate.error;
    },
    async acknowledge(activityId) {
      if (mutationBlocked()) return "save-uncertain";
      const retry = retryPending(); if (retry) return retry;
      const snapshot = get().snapshot; if (!snapshot) return "pet-missing";
      const candidate = acknowledgeReceipt(snapshot, activityId, clock()); return candidate.ok ? begin("acknowledgeCompletion", snapshot, candidate.value, { tag: "acknowledge", activityId }) : candidate.error;
    },
    async updateAppearance(appearance) {
      if (mutationBlocked()) return "save-uncertain";
      const retry = retryPending(); if (retry) return retry;
      const snapshot = get().snapshot; if (!snapshot?.game.pet) return "pet-missing";
      if (snapshot.game.completionReceipts.some((receipt) => !receipt.acknowledgedAt)) return "completion-receipt-pending";
      return begin("updateAppearance", snapshot, { ...snapshot.game, pet: { ...snapshot.game.pet, appearance } }, { tag: "appearance", appearance });
    },
    async refreshRecovery() {
      const current = get().recovery;
      if (current?.tag !== "uncertainImmediate") { await get().bootstrap(); return; }
      set({ busy: true, error: null });
      try {
        const result = await get().adapter.load();
        if (result.tag === "ready" || result.tag === "recovered") {
          set({ snapshot: result.snapshot, view: "recovery", recovery: current, error: current.messageId, recoveredNotice: result.tag === "recovered" ? result.messageId ?? "save.recovered" : null });
        } else {
          set({ error: result.tag === "missing" ? "save.missing-after-uncertain-write" : result.messageId ?? result.tag });
        }
      } catch { set({ error: "native.load-unavailable" }); }
      finally { set({ busy: false }); }
    },
    async reset() {
      if (get().recovery?.tag !== "corrupt") return;
      set({ busy: true });
      try {
        const result = await get().adapter.reset();
        if (result.tag === "reset") set({ snapshot: null, view: "setup", error: null, readOnly: false, recovery: null, pendingTransition: null });
        else set({ error: result.messageId ?? result.tag, readOnly: result.mode === "readOnly" });
      } catch { set({ error: "native.reset-unavailable" }); }
      finally { set({ busy: false }); }
    }
  };
});
