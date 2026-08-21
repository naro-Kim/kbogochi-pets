// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "./App";
import { useAppStore } from "./store";
import type { NativeAdapter } from "../platform/adapter";

const adapter: NativeAdapter = {
  load: async () => ({ tag: "missing" }),
  commit: async (_kind, expectedRevision, _precondition, game) => ({ tag: "committed", outcome: null, snapshot: { schemaVersion: 1, revision: expectedRevision + 1, writtenAt: "2030-01-01T00:00:00.000Z", ledgerFloorRevision: 0, commitLedger: [], game } }),
  reset: async () => ({ tag: "reset" })
};

describe("first-session UI", () => {
  beforeEach(() => {
    localStorage.clear();
    useAppStore.setState({ adapter, view: "booting", snapshot: null, error: null, readOnly: false, busy: false });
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
});
