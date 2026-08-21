# Kbogochi Pets

Local-first desktop-pet prototype for baseball fans. Create one player-pet, care for them, and run select-and-observe baseball drills that resolve from UTC timestamps after the app reopens.

## Frontend prototype

The frontend is React + TypeScript + Vite with TanStack Router and Zustand. It renders a fixed 320 × 288 logical-pixel room inside a whole-number scaled, letterboxed viewport. Asset files are deliberately not included yet: the UI renders a labelled placeholder composite using the design contract's bounds.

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
