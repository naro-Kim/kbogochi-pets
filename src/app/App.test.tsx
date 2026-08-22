// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, PetPreview } from "./App";
import { resetAppearanceAssetCacheForTests, updateCompositionLoadState } from "./composition-load";
import { useAppStore } from "./store";
import type { NativeAdapter } from "../platform/adapter";
import { DRILLS } from "../domain/catalog";
import { emptySnapshot, initialPet, startActivity } from "../domain/game";

const adapter: NativeAdapter = {
  load: async () => ({ tag: "missing" }),
  commit: async (_kind, expectedRevision, _precondition, game) => ({ tag: "committed", outcome: null, snapshot: { schemaVersion: 1, revision: expectedRevision + 1, writtenAt: "2030-01-01T00:00:00.000Z", ledgerFloorRevision: 0, commitLedger: [], game } }),
  reset: async () => ({ tag: "reset" })
};

async function loadPreview(preview: HTMLElement) {
  for (const layer of preview.querySelectorAll<HTMLImageElement>("[data-layer-id]")) fireEvent.load(layer);
  await waitFor(() => expect(preview).toHaveAttribute("data-render-state", "ready"));
}

describe("first-session UI", () => {
  beforeEach(() => {
    localStorage.clear();
    resetAppearanceAssetCacheForTests();
    useAppStore.setState({ adapter, view: "booting", snapshot: null, error: null, readOnly: false, busy: false, recovery: null, recoveredNotice: null, pendingTransition: null });
  });
  it("keeps creation disabled until a valid name and then reaches the room", async () => {
    render(<App />);
    const name = await screen.findByLabelText("What is your player's name?");
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    fireEvent.change(name, { target: { value: "Kim" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    const appearanceScroll = screen.getByRole("region", { name: "Appearance options" });
    const customizePanel = appearanceScroll.parentElement;
    const customizeActions = screen.getByRole("button", { name: "Review" }).parentElement;
    expect(appearanceScroll).toHaveClass("customize-scroll");
    expect(appearanceScroll).toHaveAttribute("tabindex", "0");
    expect(customizePanel).toHaveClass("customize-panel");
    expect(customizeActions).toHaveClass("actions");
    expect(appearanceScroll.contains(customizeActions)).toBe(false);
    Object.defineProperty(appearanceScroll, "scrollHeight", { configurable: true, value: 307 });
    Object.defineProperty(appearanceScroll, "clientHeight", { configurable: true, value: 220 });
    fireEvent.keyDown(appearanceScroll, { key: "End" });
    expect(appearanceScroll.scrollTop).toBe(307);
    fireEvent.keyDown(appearanceScroll, { key: "Home" });
    expect(appearanceScroll.scrollTop).toBe(0);
    expect(screen.queryByText(/Uniform shown in sprite/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Type Tall" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Body type" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Field" }));
    fireEvent.click(screen.getByRole("button", { name: "Ponytail" }));
    fireEvent.click(screen.getByRole("button", { name: "Jersey Away" }));
    fireEvent.click(screen.getByRole("button", { name: "Handheld None" }));
    const setupPreview = screen.getByRole("figure", { name: /Preset Rookie.*Type Compact.*Field.*Ponytail.*Cheerful.*Round.*Smile.*Jersey Away.*Cap Navy.*Handheld None; idle/ });
    const compositionKey = setupPreview.getAttribute("data-composition-key");
    await loadPreview(setupPreview);
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(screen.getByRole("figure", { name: /Player preview/ })).toHaveAttribute("data-composition-key", compositionKey);
    fireEvent.click(screen.getByRole("button", { name: "Create pet" }));
    await waitFor(() => expect(screen.getByTestId("action-train")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Eat" })).toBeEnabled();
    expect(useAppStore.getState().snapshot?.game.pet?.appearance).toMatchObject({
      colorId: "color.field",
      hairId: "hair.ponytail",
      costumeSlots: { jersey: "costume.jersey-away", handheld: "costume.handheld-none" },
    });
    expect(screen.getByTestId("room-surface")).toHaveAttribute("data-material", "cream-paper");
    expect(screen.getByTestId("action-train").querySelector("img")).toHaveAttribute("src", expect.stringContaining("train"));
    const roomPreview = screen.getByRole("figure", { name: /Player preview/ });
    expect(roomPreview).toHaveAttribute("data-composition-key", compositionKey);
    expect(roomPreview).toHaveClass("pet-preview--modular", "pet-preview--room");
    expect(roomPreview).toHaveAttribute("data-figure-origin", "128,88");
    expect(roomPreview).toHaveAttribute("data-frame-offset", "0,8");
    expect(roomPreview).toHaveAttribute("data-baseline", "160,152");
    const roomFrame = roomPreview.querySelector(".pet-layer-frame");
    expect(roomFrame).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Costume" }));
    const costumePreview = screen.getByRole("dialog", { name: "Costume" }).querySelector("figure");
    expect(costumePreview).toHaveAttribute("data-composition-key", compositionKey);
  });
  it("uses the privacy-safe silhouette after a sprite load failure and resets for a new requested sprite", async () => {
    render(<App />);
    const preview = await screen.findByLabelText(/^Player preview:/);
    expect(preview).toHaveAttribute("aria-busy", "true");
    const failedLayer = preview.querySelector<HTMLImageElement>('[data-layer-id="hair.short-side-part"]');
    expect(failedLayer).not.toBeNull();
    fireEvent.error(failedLayer!);
    expect(preview).toHaveAttribute("data-render-state", "fallback");
    expect(preview).toHaveAttribute("data-asset-diagnostic", "hair.short-side-part");
    const fallbackImage = preview.querySelector<HTMLImageElement>(".pet-sprite--fallback");
    expect(fallbackImage).toHaveAttribute("src", expect.stringContaining("silhouettes/front-idle.png"));
    expect(fallbackImage).toHaveAttribute("width", "64");
    expect(fallbackImage).toHaveAttribute("height", "64");
    const diagnostic = screen.getByRole("status", { name: "Player art fallback: hair.short-side-part" });
    expect(diagnostic).toHaveTextContent("hair.short-side-part");
    expect(diagnostic).not.toHaveTextContent("/");

    fireEvent.change(screen.getByLabelText("What is your player's name?"), { target: { value: "Kim" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Jersey Away" }));
    const nextPreview = screen.getByRole("figure", { name: /Jersey Away/ });
    expect(nextPreview).not.toHaveAttribute("data-asset-diagnostic");
    await loadPreview(nextPreview);
  });
  it("keeps a new composition atomic through preload and ignores stale generation events", async () => {
    const created = initialPet("Kim"); if (!created.ok) throw new Error("fixture");
    render(<PetPreview appearance={created.value.appearance} />);
    const preview = screen.getByRole("figure", { name: /Player preview/ });
    const layers = [...preview.querySelectorAll<HTMLImageElement>("[data-layer-id]")];
    expect(layers).toHaveLength(9);
    expect(preview).toHaveAttribute("aria-busy", "true");
    expect(preview.querySelector(".pet-layer-stack")).toHaveAttribute("aria-hidden", "true");
    for (const layer of layers.slice(0, -1)) fireEvent.load(layer);
    expect(preview).toHaveAttribute("data-render-state", "loading");
    fireEvent.load(layers.at(-1)!);
    await waitFor(() => expect(preview).toHaveAttribute("data-render-state", "ready"));
    expect(preview.querySelector(".pet-layer-stack")).toHaveAttribute("aria-hidden", "false");
    expect(preview.querySelector(".pet-sprite--fallback")).not.toBeInTheDocument();

    const original = { key: "current", loadedAssetIds: new Set<string>(), failedAssetId: null };
    expect(updateCompositionLoadState(original, { type: "loaded", key: "stale", assetId: "hair.ponytail" })).toBe(original);
    const failed = updateCompositionLoadState(original, { type: "failed", key: "current", assetId: "eyes.round" });
    expect(updateCompositionLoadState(failed, { type: "loaded", key: "current", assetId: "hair.ponytail" })).toBe(failed);
  });
  it("updates composition identity and complete semantics for every selectable setup value", async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText("What is your player's name?"), { target: { value: "Kim" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.queryByRole("group", { name: "Body type" })).not.toBeInTheDocument();
    const sequence = [
      ["Preset Veteran", "Preset Veteran"], ["Preset Rookie", "Preset Rookie"],
      ["Sky", "Sky"], ["Field", "Field"], ["Sunset", "Sunset"],
      ["Curly Crop", "Curly Crop"], ["Ponytail", "Ponytail"], ["Short Side Part", "Short Side Part"],
      ["Calm", "Calm"], ["Cheerful", "Cheerful"], ["Keen", "Keen"], ["Round", "Round"],
      ["Neutral", "Neutral"], ["Smile", "Smile"], ["Jersey Away", "Jersey Away"], ["Jersey Home", "Jersey Home"],
      ["Cap None", "Cap None"], ["Cap Navy", "Cap Navy"],
      ["Handheld Ball", "Handheld Ball"], ["Handheld None", "Handheld None"], ["Handheld Glove", "Handheld Glove"],
    ] as const;
    let previousKey = screen.getByRole("figure", { name: /Player preview/ }).getAttribute("data-composition-key");
    for (const [buttonName, semantic] of sequence) {
      fireEvent.click(screen.getByRole("button", { name: buttonName }));
      const preview = screen.getByRole("figure", { name: /Player preview/ });
      expect(preview.getAttribute("data-composition-key")).not.toBe(previousKey);
      expect(preview).toHaveAccessibleName(expect.stringContaining(semantic));
      expect(preview).toHaveAccessibleName(expect.stringContaining("Type Compact"));
      previousKey = preview.getAttribute("data-composition-key");
    }
  });
  it("fails unknown required appearance IDs closed without exposing their values", () => {
    const created = initialPet("Kim"); if (!created.ok) throw new Error("fixture");
    const unknown = { ...created.value.appearance, hairId: "hair.private-unknown-value" };
    render(<PetPreview appearance={unknown} />);
    const preview = screen.getByRole("figure", { name: /appearance unavailable; idle; art fallback pet\.fallback-silhouette/ });
    expect(preview).toHaveAttribute("data-render-state", "fallback");
    expect(preview).toHaveAttribute("data-asset-diagnostic", "pet.fallback-silhouette");
    expect(preview).not.toHaveAccessibleName(expect.stringContaining("private-unknown-value"));
    expect(preview.querySelector("[data-layer-id]")).not.toBeInTheDocument();
  });
  it("keeps Costume and both ability tracks available while an activity is active", async () => {
    const created = initialPet("Kim"); if (!created.ok) throw new Error("fixture");
    const base = { ...emptySnapshot(), revision: 1, game: { pet: created.value, activeActivity: null, completionReceipts: [] } };
    const active = startActivity(base, DRILLS[0], new Date("2030-01-01T00:00:00Z")); if (!active.ok) throw new Error("fixture");
    useAppStore.setState({ adapter: { ...adapter, load: async () => ({ tag: "ready", snapshot: { ...base, game: active.value } }) } });
    render(<App />);
    for (const name of ["Train", "Eat", "Play", "Rest"]) expect(await screen.findByRole("button", { name })).toBeDisabled();
    const costume = screen.getByRole("button", { name: "Costume" });
    expect(costume).toBeEnabled();
    expect(screen.getByRole("button", { name: "Pitching · 5 stats" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Position · 5 stats" })).toBeEnabled();
    const blockReason = screen.getByText("An activity is already in progress.");
    expect(blockReason).toBeVisible();
    expect(blockReason).toHaveAttribute("id", "pet-action-block-reason");
    expect(blockReason).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("button", { name: "Train" })).toHaveAttribute("aria-describedby", blockReason.id);
    expect(costume).not.toHaveAttribute("aria-describedby");
    expect(document.querySelector('[data-sprite="action-bullpen-pitching"]')).toBeInTheDocument();
    expect(document.querySelector('[data-material="grass-rug"]')).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(3);
    fireEvent.click(costume);
    expect(screen.getByRole("dialog", { name: "Costume" })).toBeInTheDocument();
    expect(screen.getByText("Current activity is preserved on save.")).toBeInTheDocument();
  });
  it("blocks every room mutation while a completion receipt is pending", async () => {
    const created = initialPet("Kim"); if (!created.ok) throw new Error("fixture");
    const pending = {
      activityId: "activity-pending",
      definitionId: DRILLS[0].id,
      resolvedAt: "2030-01-01T00:00:30.000Z",
      outcome: {
        requested: DRILLS[0].outcome,
        appliedAbilityDeltas: {},
        appliedConditionDeltas: {},
        cappedKeys: [],
      },
      acknowledgedAt: null,
    };
    const saved = { ...emptySnapshot(), revision: 2, game: { pet: created.value, activeActivity: null, completionReceipts: [pending] } };
    useAppStore.setState({ adapter: { ...adapter, load: async () => ({ tag: "ready", snapshot: saved }) } });
    render(<App />);
    expect(await screen.findByRole("dialog", { name: "Result ready" })).toBeInTheDocument();
    expect(document.querySelector('[data-sprite="action-victory"]')).toBeInTheDocument();
    const roomSurface = screen.getByTestId("room-surface");
    expect(roomSurface).toHaveAttribute("inert");
    expect(roomSurface).toHaveAttribute("aria-hidden", "true");
    for (const name of ["Train", "Eat", "Play", "Rest", "Costume"]) {
      const action = screen.getByRole("button", { name, hidden: true });
      expect(action).toBeDisabled();
      expect(action).toHaveAttribute("aria-describedby", "pet-action-block-reason");
    }
    const pendingReason = screen.getByText("Review this result before making changes.");
    expect(pendingReason).toHaveAttribute("id", "pet-action-block-reason");
    expect(pendingReason).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("button", { name: "Pitching · 5 stats", hidden: true })).toBeEnabled();
    const continueButton = screen.getByRole("button", { name: "Continue" });
    expect(continueButton).toBeEnabled();
    expect(continueButton).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "View abilities" }));
    expect(screen.getByRole("heading", { name: "Pitching" })).toBeInTheDocument();
    const dialog = screen.getByRole("dialog", { name: "Result ready" });
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(dialog).toBeInTheDocument();
    continueButton.focus();
    fireEvent.keyDown(dialog, { key: "Tab" });
    expect(pendingReason).toHaveFocus();
  });
  it("exposes a focusable reason while action controls are busy", async () => {
    const created = initialPet("Kim"); if (!created.ok) throw new Error("fixture");
    const saved = { ...emptySnapshot(), revision: 1, game: { pet: created.value, activeActivity: null, completionReceipts: [] } };
    useAppStore.setState({ adapter: { ...adapter, load: async () => ({ tag: "ready", snapshot: saved }) } });
    render(<App />);
    const train = await screen.findByRole("button", { name: "Train" });
    act(() => useAppStore.setState({ busy: true }));
    const busyReason = screen.getByText("Saving your last change. Actions will unlock when it finishes.");
    expect(busyReason).toHaveAttribute("id", "pet-action-block-reason");
    expect(busyReason).toHaveAttribute("tabindex", "0");
    expect(train).toBeDisabled();
    expect(train).toHaveAttribute("aria-describedby", busyReason.id);
    expect(screen.getByRole("button", { name: "Costume" })).toHaveAttribute("aria-describedby", busyReason.id);
  });
  it("contains modal focus, pins actions, closes with Escape, and restores trigger focus", async () => {
    const created = initialPet("Kim"); if (!created.ok) throw new Error("fixture");
    const saved = { ...emptySnapshot(), revision: 1, game: { pet: created.value, activeActivity: null, completionReceipts: [] } };
    useAppStore.setState({ adapter: { ...adapter, load: async () => ({ tag: "ready", snapshot: saved }) } });
    render(<App />);
    const train = await screen.findByRole("button", { name: "Train" });
    train.focus();
    fireEvent.click(train);
    const dialog = screen.getByRole("dialog", { name: "Training" });
    const close = screen.getByRole("button", { name: "Close Training" });
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(close).toHaveFocus();
    expect(screen.getByTestId("room-surface")).toHaveAttribute("inert");
    const modalActions = screen.getByTestId("modal-actions");
    expect(dialog.querySelector(".modal-content")?.contains(modalActions)).toBe(false);
    expect(modalActions).toContainElement(cancel);
    expect(screen.getByTestId("room-footer")).toHaveClass("room-footer");
    cancel.focus();
    fireEvent.keyDown(dialog, { key: "Tab" });
    expect(close).toHaveFocus();
    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    expect(cancel).toHaveFocus();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Training" })).not.toBeInTheDocument();
    expect(train).toHaveFocus();
  });
  it("only exposes destructive reset for an explicitly corrupt save", async () => {
    useAppStore.setState({ adapter: { ...adapter, load: async () => ({ tag: "incompatibleNewer", messageId: "save.newer" }) } });
    const { unmount } = render(<App />);
    expect(await screen.findByRole("heading", { name: "Save needs an upgrade" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reset save…" })).not.toBeInTheDocument();
    unmount();
    useAppStore.setState({ view: "booting", adapter: { ...adapter, load: async () => ({ tag: "corrupt", messageId: "save.corrupt" }) } });
    render(<App />);
    expect(await screen.findByRole("button", { name: "Reset save…" })).toBeInTheDocument();
  });
  it("replaces every mutation control with safe status and exit actions after an uncertain Eat horizon", async () => {
    const created = initialPet("Kim"); if (!created.ok) throw new Error("fixture");
    const base = { ...emptySnapshot(), revision: 2, game: { pet: created.value, activeActivity: null, completionReceipts: [] } };
    let commits = 0;
    useAppStore.setState({ adapter: { ...adapter, load: async () => ({ tag: "ready", snapshot: base }), commit: async () => { commits += 1; return { tag: "retryHorizonExceeded", snapshot: base, ledgerFloorRevision: 2 }; } } });
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "Eat" }));
    expect(await screen.findByRole("heading", { name: "Save outcome is uncertain" })).toBeInTheDocument();
    for (const name of ["Train", "Eat", "Play", "Rest", "Costume"]) expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload save status" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Exit" })).toBeEnabled();
    expect(commits).toBe(1);
  });
});
