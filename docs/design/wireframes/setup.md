# Wireframe — Setup and confirmation

```text
320 × 288 logical pixels
┌────────────────────────────────────────────────────────────────┐
│ KBGOCHI PETS                         Step 2/2 · Preview         │  y 4–31
├────────────────────────────────────────────────────────────────┤
│  Name [ Kimball____________ ]  ✓ Valid                           │
│ ┌────────────── preview (64 × 64; pet.composite.v1) ─────────┐ │
│ │                         [ layered pet ]                      │ │
│ └────────────────────────────────────────────────────────────┘ │
│  Body preset       [ Rookie ✓ ] [ Veteran ]                     │
│  Body type         [ Compact ✓] [ Tall    ]                     │
│  Color             [ Sunset ✓ ] [ Sky     ] [ Field ]           │
│  Hair              [ Side part✓] [ Curly  ] [ Ponytail ]        │
│  Face / Eyes       [ Cheerful✓] [ Calm   ]  [ Round ✓] [ Keen ] │
│  Lips              [ Smile ✓ ] [ Neutral ]                      │
│  Jersey / Cap      [ Home ✓  ] [ Away    ]  [ Cap ✓ ] [ None ]  │
│  Handheld          [ Glove ✓ ] [ Ball    ] [ None ]              │
│                                                  [Back] [Review] │ y 260–283
└────────────────────────────────────────────────────────────────┘
```

- First step shows name and Continue; appearance controls appear only after valid name. Review replaces the option area with a text summary and **Create pet** / Edit.
- Each option is a labelled button (not a sprite-only target). The preview appears as a deliberate silhouette/checker fallback when assets are unavailable.
- Create commit state replaces primary action with “Creating your pet…” and prevents double activation. Error state keeps this exact screen/draft and supplies Retry plus Edit.
