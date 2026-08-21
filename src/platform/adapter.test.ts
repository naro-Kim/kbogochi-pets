// @vitest-environment jsdom
import { DEFAULT_APPEARANCE } from "../domain/catalog";
import { initialPet } from "../domain/game";
import { createAdapter, listenForNativeResume } from "./adapter";

describe("browser persistence adapter", () => {
  beforeEach(() => localStorage.clear());
  it("starts missing and commits an authoritative browser snapshot", async () => { const adapter = createAdapter(); expect(await adapter.load()).toEqual({ tag: "missing" }); const pet = initialPet("Kim", DEFAULT_APPEARANCE); if (!pet.ok) throw new Error("fixture"); const committed = await adapter.commit("createPet", 0, { petId: null, activeActivityId: null, receiptActivityId: null }, { pet: pet.value, activeActivity: null, completionReceipts: [] }, "transition-test"); expect(committed.tag).toBe("committed"); expect((await adapter.load())).toMatchObject({ tag: "ready", snapshot: { revision: 1, game: { pet: { name: "Kim" } } } }); });
  it("cleans up a listener that resolves after StrictMode has already unmounted", async () => {
    let resolveListener!: (unlisten: () => void) => void;
    const unlisten = vi.fn();
    Object.defineProperty(window, "__TAURI__", { configurable: true, value: { event: { listen: vi.fn(() => new Promise((resolve) => { resolveListener = resolve; })) } } });
    const cleanup = listenForNativeResume(vi.fn());
    cleanup(); resolveListener(unlisten);
    await Promise.resolve();
    expect(unlisten).toHaveBeenCalledOnce();
    delete (window as Window & { __TAURI__?: unknown }).__TAURI__;
  });
});
