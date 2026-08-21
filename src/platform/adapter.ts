import type { AppliedOutcome, GameState, SaveSnapshot, TransitionKind } from "../domain/types";
import { emptySnapshot, nowUtc } from "../domain/game";

export type LoadResult = { tag: "missing" } | { tag: "ready" | "recovered"; snapshot: SaveSnapshot; messageId?: string } | { tag: "corrupt" | "incompatibleNewer" | "ioError" | "writerOwnershipUnavailable"; messageId?: string; mode?: "readOnly" | "fatal"; retryable?: boolean };
export interface StructuralPrecondition { petId: string | null; activeActivityId: string | null; receiptActivityId: string | null }
export interface CommittedTransitionResult { revision: number; writtenAt: string; game: GameState; outcome: AppliedOutcome | null }
export type CommitResult =
  | { tag: "committed"; snapshot: SaveSnapshot; outcome: AppliedOutcome | null }
  | { tag: "alreadyCommitted"; snapshot: SaveSnapshot; committed: CommittedTransitionResult }
  | { tag: "revisionConflict"; snapshot: SaveSnapshot }
  | { tag: "retryHorizonExceeded"; snapshot: SaveSnapshot; ledgerFloorRevision: number }
  | { tag: "preconditionFailed"; snapshot: SaveSnapshot; reason: string }
  | { tag: "capacityError"; resource: "saveBytes" | "completionReceipts" | "commitLedger"; messageId: string }
  | { tag: "invalidPayload" | "ioError"; messageId: string; retryable?: boolean }
  | { tag: "writerOwnershipUnavailable"; mode: "readOnly" | "fatal"; messageId: string }
  | { tag: "transportError"; messageId: string };
export type ResetResult = { tag: "reset" } | { tag: "ioError" | "writerOwnershipUnavailable"; messageId?: string; mode?: "readOnly" | "fatal" };
export interface NativeAdapter { load(): Promise<LoadResult>; commit(kind: TransitionKind, expectedRevision: number, precondition: StructuralPrecondition, game: GameState, transitionId: string): Promise<CommitResult>; reset(): Promise<ResetResult> }

const STORAGE_KEY = "kbogochi.prototype.snapshot.v1";
const memoryAdapter: NativeAdapter = {
  async load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { tag: "missing" };
    try { return { tag: "ready", snapshot: JSON.parse(raw) as SaveSnapshot }; } catch { return { tag: "corrupt", messageId: "save.corrupt" }; }
  },
  async commit(kind, expectedRevision, _precondition, game, transitionId) {
    const loaded = await this.load();
    if (loaded.tag === "ready" && loaded.snapshot.revision !== expectedRevision) return { tag: "revisionConflict", snapshot: loaded.snapshot };
    const base = loaded.tag === "ready" ? loaded.snapshot : emptySnapshot();
    const snapshot: SaveSnapshot = { ...base, revision: expectedRevision + 1, writtenAt: nowUtc(), game, commitLedger: [...base.commitLedger, { transitionId, kind }].slice(-64) };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    return { tag: "committed", snapshot, outcome: null };
  },
  async reset() { localStorage.removeItem(STORAGE_KEY); return { tag: "reset" }; }
};

type TauriInvoke = <T>(command: string, args?: Record<string, unknown>) => Promise<T>;
type NativeUnlisten = () => void;
type TauriListen = (event: string, handler: () => void) => Promise<NativeUnlisten>;
function tauriInvoke(): TauriInvoke | undefined {
  const host = window as Window & { __TAURI__?: { core?: { invoke?: TauriInvoke } } };
  return host.__TAURI__?.core?.invoke;
}
export function listenForNativeResume(handler: () => void): () => void {
  const host = window as Window & { __TAURI__?: { event?: { listen?: TauriListen } } };
  let active = true;
  let unlisten: NativeUnlisten | undefined;
  void host.__TAURI__?.event?.listen?.("native-resume", handler).then((listener) => {
    if (active) unlisten = listener;
    else listener();
  }).catch(() => undefined);
  return () => { active = false; unlisten?.(); };
}
export function createAdapter(): NativeAdapter {
  const invoke = tauriInvoke();
  if (!invoke) return memoryAdapter;
  return {
    load: async () => {
      try { return await invoke<LoadResult>("load_save", { request: { contractVersion: 1, command: "load_save" } }); }
      catch { return { tag: "ioError", messageId: "native.load-unavailable", retryable: true }; }
    },
    commit: async (kind, expectedRevision, precondition, game, transitionId) => {
      try { return await invoke<CommitResult>("commit_transition", { request: { contractVersion: 1, command: "commit_transition", kind, expectedRevision, transitionId, precondition, proposedGame: game } }); }
      catch { return { tag: "transportError", messageId: "native.commit-unavailable" }; }
    },
    reset: async () => {
      try { return await invoke<ResetResult>("reset_save", { request: { contractVersion: 1, command: "reset_save", transitionId: crypto.randomUUID(), expectedRevision: null, confirmation: "user-confirmed-reset" } }); }
      catch { return { tag: "ioError", messageId: "native.reset-unavailable" }; }
    }
  };
}
