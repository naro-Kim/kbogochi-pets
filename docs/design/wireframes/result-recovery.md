# Wireframe — Result and recovery

```text
Pending result (shown before normal Room interaction)
┌──────────────────────── Result ready ──────────────────────────┐
│ Bullpen Pitching complete                                       │
│ Requested: catalog-provided outcome                             │
│ Applied:   effective committed outcome   [Capped: … if present] │
│ Your changes are paused until this is acknowledged.             │
│                                             [Continue]          │
└────────────────────────────────────────────────────────────────┘

Recovery state
┌────────────────────── Save needs attention ─────────────────────┐
│ Your pet was not changed. We could not safely load this save.   │
│ [Retry]  [Exit]  [Reset save…]                                  │
│ Reset requires a second native confirmation and preserves/      │
│ quarantines the old file when the platform can do so.           │
└────────────────────────────────────────────────────────────────┘
```

- Continue is busy until acknowledgement commit succeeds. On a failure, retain the dialog, explain the retryable error, and keep mutations blocked.
- Result uses receipt data (`definitionId`, requested/effective deltas, capped keys) rather than recomputing values. Multiple recovery receipts display oldest-first, one at a time.
- Newer-schema and read-only variants replace Reset with a clear upgrade/read-only explanation when reset is not safe.
