import { create } from "zustand";
import { acknowledgeReceipt, applyEat, initialPet, resolveActivity, startActivity } from "../domain/game";
import type { ActivityDefinition, Appearance, DomainError, SaveSnapshot, TransitionKind } from "../domain/types";
import { createAdapter, type NativeAdapter, type StructuralPrecondition } from "../platform/adapter";

type View = "booting" | "setup" | "room" | "recovery";
interface AppStore {
  adapter: NativeAdapter; view: View; snapshot: SaveSnapshot | null; error: string | null; readOnly: boolean; busy: boolean;
  bootstrap(): Promise<void>; createPet(name: string, appearance: Appearance): Promise<DomainError | null>;
  start(definition: ActivityDefinition): Promise<DomainError | null>; resolve(): Promise<DomainError | null>; eat(): Promise<DomainError | null>;
  acknowledge(activityId: string): Promise<DomainError | null>; updateAppearance(appearance: Appearance): Promise<DomainError | null>; reset(): Promise<void>;
}
const id = () => `transition-${crypto.randomUUID()}`;
const clock = () => new Date();
function precondition(kind: TransitionKind, current: SaveSnapshot, proposed: SaveSnapshot["game"]): StructuralPrecondition {
  const pending = current.game.completionReceipts.find((receipt) => receipt.acknowledgedAt === null)?.activityId ?? null;
  return {
    petId: current.game.pet?.id ?? null,
    activeActivityId: kind === "startActivity" ? proposed.activeActivity?.id ?? null : current.game.activeActivity?.id ?? null,
    receiptActivityId: kind === "resolveActivity" ? proposed.completionReceipts.find((receipt) => receipt.acknowledgedAt === null)?.activityId ?? null : pending
  };
}
export const useAppStore = create<AppStore>((set, get) => {
  const commit = async (kind: TransitionKind, game: NonNullable<SaveSnapshot>["game"], base?: SaveSnapshot): Promise<DomainError | null> => {
    const current = get().snapshot ?? base; if (!current) return "pet-missing";
    set({ busy: true, error: null }); const result = await get().adapter.commit(kind, current.revision, precondition(kind, current, game), game, id()); set({ busy: false });
    if (result.tag === "committed" || result.tag === "alreadyCommitted") { set({ snapshot: result.snapshot, view: result.snapshot.game.pet ? "room" : "setup" }); return null; }
    if ("snapshot" in result) set({ snapshot: result.snapshot });
    if (result.tag === "writerOwnershipUnavailable") set({ readOnly: result.mode === "readOnly" });
    set({ error: "messageId" in result ? result.messageId : result.tag === "preconditionFailed" ? result.reason : result.tag });
    return result.tag === "preconditionFailed" && result.reason === "completion-receipt-pending" ? "completion-receipt-pending" : "save-read-only";
  };
  return {
    adapter: createAdapter(), view: "booting", snapshot: null, error: null, readOnly: false, busy: false,
    async bootstrap() { set({ busy: true }); const result = await get().adapter.load(); if (result.tag === "missing") { set({ view: "setup", snapshot: null, busy: false }); return; } if (result.tag === "ready" || result.tag === "recovered") { set({ view: "room", snapshot: result.snapshot, busy: false }); if (result.snapshot.game.activeActivity && Date.now() >= Date.parse(result.snapshot.game.activeActivity.completesAt)) await get().resolve(); return; } const failure = result as Exclude<typeof result, { tag: "missing" } | { tag: "ready" | "recovered"; snapshot: SaveSnapshot }>; set({ view: "recovery", busy: false, error: failure.messageId ?? failure.tag, readOnly: failure.mode === "readOnly" }); },
    async createPet(name, appearance) { const candidate = initialPet(name, appearance); if (!candidate.ok) return candidate.error; const base: SaveSnapshot = get().snapshot ?? { schemaVersion: 1, revision: 0, writtenAt: new Date().toISOString(), ledgerFloorRevision: 0, commitLedger: [], game: { pet: null, activeActivity: null, completionReceipts: [] } }; const failure = await commit("createPet", { ...base.game, pet: candidate.value }, base); return failure; },
    async start(definition) { const snapshot = get().snapshot; if (!snapshot) return "pet-missing"; const candidate = startActivity(snapshot, definition, clock()); return candidate.ok ? commit("startActivity", candidate.value) : candidate.error; },
    async resolve() { const snapshot = get().snapshot; if (!snapshot) return "pet-missing"; const candidate = resolveActivity(snapshot, clock()); return candidate.ok ? commit("resolveActivity", candidate.value) : candidate.error; },
    async eat() { const snapshot = get().snapshot; if (!snapshot) return "pet-missing"; const candidate = applyEat(snapshot); return candidate.ok ? commit("applyImmediateCare", candidate.value) : candidate.error; },
    async acknowledge(activityId) { const snapshot = get().snapshot; if (!snapshot) return "pet-missing"; const candidate = acknowledgeReceipt(snapshot, activityId, clock()); return candidate.ok ? commit("acknowledgeCompletion", candidate.value) : candidate.error; },
    async updateAppearance(appearance) { const snapshot = get().snapshot; if (!snapshot?.game.pet) return "pet-missing"; const pending = snapshot.game.completionReceipts.some((receipt) => !receipt.acknowledgedAt); if (pending) return "completion-receipt-pending"; return commit("updateAppearance", { ...snapshot.game, pet: { ...snapshot.game.pet, appearance } }); },
    async reset() { const result = await get().adapter.reset(); if (result.tag === "reset") set({ snapshot: null, view: "setup", error: null, readOnly: false }); else set({ error: result.messageId ?? result.tag, readOnly: result.mode === "readOnly" }); }
  };
});
