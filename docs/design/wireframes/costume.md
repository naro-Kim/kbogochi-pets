# Wireframe — Costume editor

```text
┌──────────────────────── Costume ───────────────────────────────┐
│ Appearance only — no stat effect.                      [Close] │
│ ┌────────── preview (64 × 64) ──────────┐  Jersey [Home ✓][Away]│
│ │            layered pet                │  Cap    [Cap ✓][None]│
│ └────────────────────────────────────────┘  Hand   [Glove✓][Ball]│
│ Current activity: Bullpen Pitching active (preserved on save)   │
│                      [Discard draft] [Save appearance]          │
└────────────────────────────────────────────────────────────────┘
```

- Costume may open/save during an active timed activity and never edits activity/conditions/abilities.
- During an unacknowledged result, the editor can be inspected but option changes and Save are disabled with “Review this result before making changes.”
- Save success closes only after the commit response; failure keeps the local draft and offers Retry.
