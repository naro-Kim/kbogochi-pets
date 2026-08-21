# Kbogochi Pets

Local-first desktop-pet prototype for baseball fans. Create one player-pet, care for them, and run select-and-observe baseball drills that resolve from UTC timestamps after the app reopens.

## Frontend prototype

The frontend is React + TypeScript + Vite with TanStack Router and Zustand. It renders a fixed 320 × 288 logical-pixel room inside a whole-number scaled, letterboxed viewport. The interface uses the checked-in pixel asset kit for the whole-character pet presentation, action/status/ability icons, clubhouse decor, and repeatable room materials. Accessible names and visible text remain authoritative; sprites never replace interaction labels or state explanations.

The current character images are complete, transparent prototype poses and variants rather than a fully composable appearance-layer system. The stable body/face/hair/costume layer IDs remain documented for future production assets and use a bounded whole-character fallback until those individual layers and animation cycles exist.

The currently visible durations, gains, and starting values are marked **Prototype values**. They are not final product balance; see `.omc/decisions/D-01-game-balance.md`.

### Run locally

```sh
pnpm install
pnpm dev
```

The browser/dev build uses a localStorage-backed typed adapter. In a Tauri host, it calls the versioned `load_save`, `commit_transition`, and `reset_save` boundary instead. The Rust implementation remains the source of durable commits, revisions, recovery, and single-writer safety.

### Checks

```sh
pnpm lint
pnpm typecheck
pnpm test:run
pnpm build
```

## Prototype scope

- Setup: name validation plus body, color, facial, hair, and costume choices.
- Room: Train, Eat, Play, Rest, Costume, conditions, and both five-stat ability tracks.
- Catalog: Bullpen Pitching, Tee Batting, Fungo Drill, Conditioning.
- Domain: injected-clock elapsed-time completion, clamp-once outcomes, pending receipt gate, acknowledgement, and browser persistence fallback.

See `docs/agents/README.md` for ownership and `docs/testing/acceptance-matrix.md` for the independent verification plan.

## Pixel assets and design handoff

- Runtime assets: `src/assets/pixel/character/`, functional icons in `src/assets/pixel/ui/runtime-16/`, native 32 px decor in `src/assets/pixel/ui/decor/`, and `src/assets/pixel/materials/`
- Canonical inventory and missing-layer status: `docs/design/asset-manifest.json`
- Frontend integration rules: `docs/design/asset-integration.md`
- Color, typography, focus, and interaction tokens: `docs/design/tokens.md`
- Source-sheet prompts and extraction notes: `docs/design/asset-prompts/`

Source sheets and contact sheets are review artifacts. Runtime code should import the extracted native-size PNGs, preserve integer dimensions, and apply nearest-neighbor rendering. Compact functional controls use the committed 16×16 derivatives directly; the browser does not reduce their 32×32 source art.
