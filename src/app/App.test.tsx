// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "./App";
import { useAppStore } from "./store";
import type { NativeAdapter } from "../platform/adapter";
import { DRILLS } from "../domain/catalog";
import { emptySnapshot, initialPet, startActivity } from "../domain/game";

const adapter: NativeAdapter = {
  load: async () => ({ tag: "missing" }),
  commit: async (_kind, expectedRevision, _precondition, game) => ({ tag: "committed", outcome: null, snapshot: { schemaVersion: 1, revision: expectedRevision + 1, writtenAt: "2030-01-01T00:00:00.000Z", ledgerFloorRevision: 0, commitLedger: [], game } }),
  reset: async () => ({ tag: "reset" })
};

describe("first-session UI", () => {
  beforeEach(() => {
    localStorage.clear();
    useAppStore.setState({ adapter, view: "booting", snapshot: null, error: null, readOnly: false, busy: false, recovery: null, recoveredNotice: null, pendingTransition: null });
  });
  it("keeps creation disabled until a valid name and then reaches the room", async () => {
    render(<App />);
    const name = await screen.findByLabelText("What is your player's name?");
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    fireEvent.change(name, { target: { value: "Kim" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    fireEvent.click(screen.getByRole("button", { name: "Create pet" }));
    await waitFor(() => expect(screen.getByTestId("action-train")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Eat" })).toBeEnabled();
  });
  it("disables every mutation while an activity is active but leaves status accessible", async () => {
    const created = initialPet("Kim"); if (!created.ok) throw new Error("fixture");
    const base = { ...emptySnapshot(), revision: 1, game: { pet: created.value, activeActivity: null, completionReceipts: [] } };
    const active = startActivity(base, DRILLS[0], new Date("2030-01-01T00:00:00Z")); if (!active.ok) throw new Error("fixture");
    useAppStore.setState({ adapter: { ...adapter, load: async () => ({ tag: "ready", snapshot: { ...base, game: active.value } }) } });
    render(<App />);
    for (const name of ["Train", "Eat", "Play", "Rest", "Costume"]) expect(await screen.findByRole("button", { name })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Ability details" })).toBeEnabled();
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
