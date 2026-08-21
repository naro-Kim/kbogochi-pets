# Wireframe — Training catalog and active state

```text
┌────────────────────────── Training ────────────────────────────┐
│ Choose a timed, select-and-observe drill.             [Close]  │
│ ┌ Bullpen Pitching     Pitching       [Available]  [Details] ┐ │
│ ├ Tee Batting          Batting        [Available]  [Details] ┤ │
│ ├ Fungo Drill          Fielding       [Blocked: …] [Details] ┤ │
│ └ Conditioning         Conditioning   [Available]  [Details] ┘ │
│                                                                  │
│ Detail: description, catalog-provided duration/effect text      │
│         Prototype values label when applicable                   │
│                                       [Cancel] [Start activity] │
└────────────────────────────────────────────────────────────────┘

Active Room strip:  ◷ Bullpen Pitching active · remaining time
```

- Modal uses `24,28,272,232`; each row is full-width keyboard-focusable and never requires drag/timing input.
- Details owns the start confirmation. Domain availability/reason is authoritative; the visual uses a text reason plus disabled style.
- While a receipt is pending, opening Training is allowed only to inspect catalog information; Start remains blocked by the result explanation.
