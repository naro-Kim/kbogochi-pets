# Wireframe — Room

```text
320 × 288 logical pixels
┌────────────────────────────────────────────────────────────────┐
│ [Train] [Eat] [Play] [Rest] [Costume]                            │  y 4–31
├────────────────────────────────────────────────────────────────┤
│ window    poster             shelf / glove                       │
│                                                                │
│          locker         [ pet + optional state effect ]       │
│                                                                │  y 36–193
│ desk / bat rack                 colorful clubhouse room          │
├────────────────────────────────────────────────────────────────┤
│ ● Idle — choose an activity.                  [Ability details] │  y 196–217
├────────────────────────────────────────────────────────────────┤
│ HEALTH  [■■■■□□□□]    MOOD [■■■■■□□□]    ENERGY [■■■■□□□□]     │
│ [Pitching: 5 abilities]          [Position player: 5 abilities] │  y 222–283
└────────────────────────────────────────────────────────────────┘
```

- Action labels stay visible even if their state changes. An active timed activity adds a clock/badge and a textual disabled reason to Train/Eat/Play/Rest; Costume/status remain usable.
- A pending unacknowledged result opens its dialog before this room accepts any mutation; all five actions show “Review this result before making changes.”
- Decorations occupy only room z-bands and must never overlap the action rail, footer, or pet’s readable face.
