import { DEFAULT_APPEARANCE, DRILLS } from "../domain/catalog";
import { applyEat, emptySnapshot, initialPet } from "../domain/game";
import type { SaveSnapshot } from "../domain/types";
import type { NativeAdapter } from "../platform/adapter";
import { useAppStore } from "./store";

const snapshot = (game = emptySnapshot().game, revision = 0): SaveSnapshot => ({ ...emptySnapshot(), revision, game });
const noReset: NativeAdapter["reset"] = async () => ({ tag: "reset" });
function resetStore(adapter: NativeAdapter) {
  useAppStore.setState({ adapter, view: "setup", snapshot: null, error: null, readOnly: false, busy: false, recovery: null, recoveredNotice: null, pendingTransition: null });
}

describe("application transition recovery", () => {
  it("keeps legacy Tall untouched on load and persists Compact on the next safe transition", async () => {
    const legacyAppearance = { ...DEFAULT_APPEARANCE, bodyTypeId: "body.type-tall" };
    const created = initialPet("Kim", legacyAppearance); if (!created.ok) throw new Error("fixture");
    const loaded = snapshot({ pet: created.value, activeActivity: null, completionReceipts: [] }, 3);
    const committedGames: Parameters<NativeAdapter["commit"]>[3][] = [];
    const adapter: NativeAdapter = {
      load: async () => ({ tag: "ready", snapshot: loaded }),
      commit: async (_kind, expectedRevision, _precondition, game) => {
        committedGames.push(game);
        return { tag: "committed", outcome: null, snapshot: { ...loaded, revision: expectedRevision + 1, game } };
      },
      reset: noReset,
    };
    resetStore(adapter);
    await useAppStore.getState().bootstrap();
    expect(useAppStore.getState().snapshot?.game.pet?.appearance.bodyTypeId).toBe("body.type-tall");
    expect(committedGames).toHaveLength(0);
    await expect(useAppStore.getState().eat()).resolves.toBeNull();
    expect(committedGames[0].pet?.appearance.bodyTypeId).toBe("body.type-compact");
    expect(useAppStore.getState().snapshot?.game.pet?.appearance.bodyTypeId).toBe("body.type-compact");
  });

  it("retries a lost first-save response with the byte-identical retained intent", async () => {
    const calls: Parameters<NativeAdapter["commit"]>[] = [];
    const created = initialPet("Kim", DEFAULT_APPEARANCE); if (!created.ok) throw new Error("fixture");
    const saved = snapshot({ ...emptySnapshot().game, pet: created.value }, 1);
    const adapter: NativeAdapter = {
      load: async () => ({ tag: "missing" }),
      commit: async (...args) => { calls.push(args); return calls.length === 1 ? { tag: "transportError", messageId: "lost" } : { tag: "alreadyCommitted", snapshot: saved, committed: { revision: 1, writtenAt: saved.writtenAt, game: saved.game, outcome: null } }; },
      reset: noReset
    };
    resetStore(adapter);
    await expect(useAppStore.getState().createPet("Kim", DEFAULT_APPEARANCE)).resolves.toBe("save-uncertain");
    expect(useAppStore.getState().busy).toBe(false);
    expect(useAppStore.getState().pendingTransition).not.toBeNull();
    await expect(useAppStore.getState().createPet("Changed draft", DEFAULT_APPEARANCE)).resolves.toBeNull();
    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual(calls[0]);
    expect(useAppStore.getState().pendingTransition).toBeNull();
  });

  it("clears busy but retains the uncertain intent when an adapter rejects", async () => {
    const adapter: NativeAdapter = { load: async () => ({ tag: "missing" }), commit: async () => { throw new Error("disconnected"); }, reset: noReset };
    resetStore(adapter);
    await expect(useAppStore.getState().createPet("Kim", DEFAULT_APPEARANCE)).resolves.toBe("save-uncertain");
    expect(useAppStore.getState()).toMatchObject({ busy: false, error: "native.commit-unavailable" });
    expect(useAppStore.getState().pendingTransition?.kind).toBe("createPet");
  });

  it("retains and retries a retryable native I/O response with the identical intent", async () => {
    const calls: Parameters<NativeAdapter["commit"]>[] = [];
    const created = initialPet("Kim"); if (!created.ok) throw new Error("fixture");
    const saved = snapshot({ pet: created.value, activeActivity: null, completionReceipts: [] }, 1);
    const adapter: NativeAdapter = {
      load: async () => ({ tag: "missing" }),
      commit: async (...args) => { calls.push(args); return calls.length === 1 ? { tag: "ioError", retryable: true, messageId: "save.write-retry" } : { tag: "committed", snapshot: saved, outcome: null }; },
      reset: noReset
    };
    resetStore(adapter);
    await expect(useAppStore.getState().createPet("Kim", DEFAULT_APPEARANCE)).resolves.toBe("save-uncertain");
    expect(useAppStore.getState()).toMatchObject({ busy: false, pendingTransition: { kind: "createPet" } });
    await expect(useAppStore.getState().createPet("Different", DEFAULT_APPEARANCE)).resolves.toBeNull();
    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual(calls[0]);
  });

  it("reloads and re-evaluates a revision conflict instead of overwriting it", async () => {
    const calls: Parameters<NativeAdapter["commit"]>[] = [];
    const reloaded = snapshot(emptySnapshot().game, 4);
    const adapter: NativeAdapter = {
      load: async () => ({ tag: "missing" }),
      commit: async (...args) => { calls.push(args); return calls.length === 1 ? { tag: "revisionConflict", snapshot: reloaded } : { tag: "committed", outcome: null, snapshot: { ...reloaded, revision: 5, game: args[3] } }; },
      reset: noReset
    };
    resetStore(adapter);
    await expect(useAppStore.getState().createPet("Kim", DEFAULT_APPEARANCE)).resolves.toBeNull();
    expect(calls).toHaveLength(2);
    expect(calls[0][1]).toBe(0);
    expect(calls[1][1]).toBe(4);
    expect(calls[1][4]).not.toBe(calls[0][4]);
    expect(useAppStore.getState().snapshot?.revision).toBe(5);
  });

  it("moves an expired Eat request into mutation-blocking uncertain recovery", async () => {
    const pet = initialPet("Kim"); if (!pet.ok) throw new Error("fixture");
    const base = snapshot({ pet: pet.value, activeActivity: null, completionReceipts: [] }, 2);
    const proposal = applyEat(base); if (!proposal.ok) throw new Error("fixture");
    let calls = 0;
    const adapter: NativeAdapter = { load: async () => ({ tag: "ready", snapshot: base }), commit: async () => { calls += 1; return { tag: "retryHorizonExceeded", snapshot: base, ledgerFloorRevision: 2 }; }, reset: noReset };
    resetStore(adapter); useAppStore.setState({ snapshot: base, view: "room" });
    await expect(useAppStore.getState().eat()).resolves.toBe("save-uncertain");
    expect(calls).toBe(1);
    expect(useAppStore.getState().pendingTransition).toBeNull();
    expect(useAppStore.getState()).toMatchObject({ view: "recovery", recovery: { tag: "uncertainImmediate", action: "eat" } });
    expect(useAppStore.getState().snapshot?.game).toEqual(base.game);
    expect(proposal.value.pet?.conditions.energy).toBeGreaterThan(base.game.pet!.conditions.energy);
    await expect(useAppStore.getState().eat()).resolves.toBe("save-uncertain");
    await expect(useAppStore.getState().start(DRILLS[0])).resolves.toBe("save-uncertain");
    expect(calls).toBe(1);
  });

  it("moves an expired Costume request into uncertain recovery without replay", async () => {
    const pet = initialPet("Kim"); if (!pet.ok) throw new Error("fixture");
    const base = snapshot({ pet: pet.value, activeActivity: null, completionReceipts: [] }, 2);
    const appearance = { ...pet.value.appearance, costumeSlots: { ...pet.value.appearance.costumeSlots, cap: "costume.cap-none" } };
    let commits = 0; let loads = 0;
    const adapter: NativeAdapter = {
      load: async () => { loads += 1; return { tag: "ready", snapshot: base }; },
      commit: async () => { commits += 1; return { tag: "retryHorizonExceeded", snapshot: base, ledgerFloorRevision: 2 }; },
      reset: noReset
    };
    resetStore(adapter); useAppStore.setState({ snapshot: base, view: "room" });
    await expect(useAppStore.getState().updateAppearance(appearance)).resolves.toBe("save-uncertain");
    expect(useAppStore.getState()).toMatchObject({ view: "recovery", recovery: { tag: "uncertainImmediate", action: "appearance" } });
    await expect(useAppStore.getState().updateAppearance(DEFAULT_APPEARANCE)).resolves.toBe("save-uncertain");
    expect(commits).toBe(1);
    await useAppStore.getState().refreshRecovery();
    expect(loads).toBe(1);
    expect(commits).toBe(1);
    expect(useAppStore.getState()).toMatchObject({ view: "recovery", recovery: { tag: "uncertainImmediate", action: "appearance" }, snapshot: { revision: 2 } });
    await useAppStore.getState().bootstrap();
    expect(loads).toBe(2);
    expect(useAppStore.getState()).toMatchObject({ view: "recovery", recovery: { tag: "uncertainImmediate" } });
  });

  it("accepts an expired start retry only when its durable activity is present", async () => {
    const pet = initialPet("Kim"); if (!pet.ok) throw new Error("fixture");
    const base = snapshot({ pet: pet.value, activeActivity: null, completionReceipts: [] }, 2);
    const adapter: NativeAdapter = { load: async () => ({ tag: "ready", snapshot: base }), commit: async (_kind, _revision, _precondition, game) => ({ tag: "retryHorizonExceeded", snapshot: { ...base, revision: 3, game }, ledgerFloorRevision: 3 }), reset: noReset };
    resetStore(adapter); useAppStore.setState({ snapshot: base, view: "room" });
    await expect(useAppStore.getState().start(DRILLS[0])).resolves.toBeNull();
    expect(useAppStore.getState().snapshot?.game.activeActivity?.definitionVersion).toBe(DRILLS[0].definitionVersion);
  });
});
