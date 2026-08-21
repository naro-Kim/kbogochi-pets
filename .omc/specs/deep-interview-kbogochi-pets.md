# Deep Interview Spec: Kbogochi Pets Desktop Prototype

## Metadata
- Interview ID: D12B1F4F-4298-4500-81CA-5279DC5B4EB3
- Rounds: 8
- Final Ambiguity Score: 17%
- Type: greenfield
- Generated: 2026-08-21T05:23:48Z
- Threshold: 0.20
- Threshold Source: default
- Initial Context Summarized: no
- Status: PASSED — PENDING EXECUTION APPROVAL

## Clarity Breakdown
| Dimension | Score | Weight | Weighted |
|-----------|------:|-------:|---------:|
| Goal Clarity | 0.92 | 0.40 | 0.368 |
| Constraint Clarity | 0.78 | 0.30 | 0.234 |
| Success Criteria | 0.76 | 0.30 | 0.228 |
| **Total Clarity** | | | **0.830** |
| **Ambiguity** | | | **0.170** |

## Topology
| Component | Status | Description | Coverage / Deferral Note |
|-----------|--------|-------------|--------------------------|
| Product definition | active | A desktop baseball-player pet for fans who want to train and care for a player. | Audience, value, first-session outcome, growth loop, and initial adoption goal defined. |
| UX and visual design | active | Room-based, clickable pixel interface with character setup, customization, care, training, and status presentation. | Primary workflow, navigation regions, customization anatomy, interaction mode, and visual references defined. Detailed wireframes remain a design deliverable. |
| Tauri architecture | active | Cross-platform Windows/macOS application using a static SPA frontend and a small native boundary. | React/Vite/TanStack direction, local-first persistence, background elapsed-time behavior, and analytics boundary defined. |
| Delivery and quality | active | A packaged first release with four drills, automated/manual verification, and an extensible data model. | Milestone shape and release gates defined; dates and signing credentials remain planning inputs. |

## Goal
Build a Windows and macOS desktop application in which baseball fans create, name, dress, care for, cheer for, and gradually develop a pixel-art baseball-player pet. The first ten minutes must establish ownership through character personalization; continued engagement comes from real-time, select-and-observe training that progresses while the application is closed.

## Product Principles
- Personal attachment precedes optimization: the first-session centerpiece is naming and customizing the pet.
- Training is asynchronous, not a dexterity mini-game.
- The pet is a two-way baseball player who can develop both pitching and position-player abilities.
- The application is local-first and fully usable without an account or internet connection.
- New drills and cosmetic content should be addable through data and assets without rewriting the simulation engine.

## Users and Problem
- Primary users: baseball fans.
- Problem: fans often imagine personally coaching or giving extra practice to a player, which is not possible in real life.
- Value proposition: provide that fantasy through a persistent baseball-player pet that users can train, grow, care for, customize, and cheer for.

## First-Session Experience
Within approximately ten minutes, a new user must be able to:
1. Launch the application and create one pet.
2. Name the pet.
3. Choose body presets/types and color options.
4. Coordinate appearance through modular parts such as hair, face, eyes, lips, and body/costume pieces.
5. Confirm the customization and enter the character room.
6. Recognize the available top-level actions and the pet's current conditions.

## Core Workflow
1. First launch opens character setup and personalization.
2. Completion enters the character room.
3. The room header exposes Train, Eat, Play, Rest, and Costume.
4. The room footer summarizes health, mood, energy, and baseball abilities; detailed abilities may open in a nested view.
5. Selecting Train opens the drill catalog.
6. Selecting a drill records its start and completion timestamps and begins a real-world timer.
7. Training continues while the application is closed.
8. On return after completion, the application resolves the result exactly once, presents an animation/result summary, applies gains and condition costs, and persists the new state.

## Training Scope
The first release contains four representative drills:
- Bullpen Pitching
- Tee Batting
- Fungo Drill
- Conditioning

The post-release catalog may expand to include:
- Pitching: Live Pitching, Half Pitching, Long Toss, Shadow Pitching.
- Batting: Soft Toss, Front Toss, Batting Practice, Bunt Practice.
- Fielding/baserunning: PFP, Cutoff & Relay, Baserunning Drills.
- Tactical/conditioning: Simulation Game, Intrasquad Game, additional Conditioning variants.

Every drill is select-and-observe and completes after real-world elapsed time. The first release has no skill-based training mini-games.

## Player Model
Every pet can develop both tracks simultaneously; there is no permanent pitcher/position-player lock.

Pitching track:
- Velocity
- Control
- Movement
- Pitcher fielding
- Pitching stamina

Position-player track:
- Contact
- Power
- Fielding
- Throwing
- Speed

Shared care conditions:
- Health
- Mood
- Energy

Exact formulas, value ranges, drill durations, gains, condition costs, caps, and balancing curves remain a game-design specification task. Conditioning should primarily improve or restore shared physical readiness while supporting stamina.

## Visual and Interaction Direction
- Retro pixel-art Tamagotchi atmosphere.
- References combine monochrome LCD simplicity, early desktop pixel interfaces, translucent handheld-console framing, and colorful room-based pixel scenes.
- The product must choose a single coherent palette/system during visual design rather than mixing all references literally.
- Primary interaction is click; hover communicates affordance.
- The desktop window supports resizing. UI regions may support rearranging or hiding where the design remains understandable.
- Pixel assets should use intentional nearest-neighbor scaling and a defined base pixel grid.

## Recommended Technical Direction
- Desktop shell: Tauri 2.
- Frontend: React + TypeScript + Vite.
- Navigation: TanStack Router for meaningful screens such as setup, room, training, costume, and settings; transient tabs and dialogs remain component state.
- Client state: Zustand or an equivalently small store.
- Domain model: framework-independent TypeScript modules for player state, drill definitions, elapsed-time resolution, stat changes, and validation.
- Persistence: versioned local JSON in the platform application-data directory for the first release.
- Native boundary: Rust/Tauri commands and narrowly scoped capabilities only where desktop behavior requires them.
- Testing: Vitest for domain logic, React Testing Library for UI behavior, and Playwright or equivalent smoke coverage for critical packaged workflows.
- No account system, cloud synchronization, or required network connection.

## Local Persistence and Time Rules
- Save the pet, customization, conditions, stats, active activity, schema version, and timestamps locally.
- Persist `startedAt` and `completesAt` in UTC for active training.
- Resolve elapsed time at startup/resume; never require a background process while the app is closed.
- Completion rewards must be idempotent and cannot be granted twice after a crash or relaunch.
- Recover safely from interrupted writes and provide a defined response to corrupt or incompatible save data.
- System-clock manipulation prevention is a non-goal for the first release unless monetization changes the risk.

## Anonymous Analytics
- Analytics is optional and disabled until the user explicitly consents.
- The application remains functional when consent is denied or the device is offline.
- Do not transmit the pet name, appearance selections, save data, or direct identity.
- Candidate events: app launch, active day, character customization completed, training started, and training completed.
- Queue consented events locally while offline and send later when connectivity returns.
- Provide persistent opt-out and deletion/reset of the anonymous analytics identifier.
- Provider selection, retention period, endpoint hosting, and privacy text remain open planning decisions.

## Business Goal
- Initial stated goal: reach 100 daily active users through aggressive viral-centered marketing.
- DAU will be measured only among users who consent to anonymous analytics, so reports must label this as measured/consented DAU rather than total DAU.
- Supporting indicators should include downloads, first-session customization completion, first training start, training return/completion, and short-term retention.

## Constraints
- Support Windows and macOS.
- Work offline and local-first.
- No required account, backend, or cloud save.
- Training progress must continue while the application is closed.
- First release includes four drills and one pet save.
- First-session personalization is the primary acceptance experience.
- Visual presentation must preserve crisp pixel rendering under supported window sizes.

## Non-Goals
- Mobile and Linux releases.
- Multiplayer, trading, leaderboards, or social accounts.
- Cloud synchronization and multi-device continuity.
- Skill-based baseball mini-games.
- The entire proposed drill catalog in the first release.
- Tamper-proof clocks or competitive anti-cheat.
- Multiple simultaneous pets unless added in a later scope decision.
- Monetization in the prototype.

## Acceptance Criteria
- [ ] A first-time user can create, name, and customize a pet through body type/preset, color, and modular appearance choices.
- [ ] The completed pet appears correctly in the room within a ten-minute first session.
- [ ] The room clearly exposes Train, Eat, Play, Rest, and Costume.
- [ ] The footer presents shared conditions and provides access to baseball ability details.
- [ ] Bullpen Pitching, Tee Batting, Fungo Drill, and Conditioning are available as data-driven drill definitions.
- [ ] Starting a drill persists UTC start/completion times and an active-training state.
- [ ] Closing and reopening the application does not pause training.
- [ ] Completed training is resolved once and only once, with visible results and persisted stat/condition changes.
- [ ] Save data survives a normal application restart on both Windows and macOS.
- [ ] Core simulation and elapsed-time rules have automated tests, including boundary and duplicate-resolution cases.
- [ ] Critical first-launch, customization, save/reload, training start, and training completion workflows pass smoke tests.
- [ ] Installable Windows and macOS release-candidate packages are produced and manually verified.
- [ ] Analytics remains disabled before consent and does not block offline operation.

## Milestone Outline
1. Product and game-design specification: formulas, durations, stat ranges, care effects, analytics events, and release acceptance matrix.
2. UX/design specification: information architecture, wireframes, responsive window rules, pixel grid, palette, asset inventory, and interaction states.
3. Repository foundation: connect the local root to `https://github.com/naro-Kim/kbogochi-pets`, scaffold Tauri/React/Vite, add TanStack Router, quality tooling, tests, and CI.
4. Personalization vertical slice: creation, naming, modular layered appearance, local save, and room entry.
5. Care and room loop: header actions, footer conditions, nested ability view, and core feedback states.
6. Training vertical slice: four drills, real-time progression, closed-app resolution, animations, results, and balancing hooks.
7. Hardening: persistence recovery, accessibility, resize behavior, analytics consent, tests, and cross-platform QA.
8. Packaging and release candidate: Windows/macOS artifacts, icons, signing/notarization plan, release notes, playtest, and go/no-go review.

## Assumptions Exposed & Resolved
| Assumption | Challenge | Resolution |
|------------|-----------|------------|
| Training should be a playable baseball mini-game. | Asked whether drills need direct skill interaction. | Drills are select-and-observe and use real elapsed time. |
| Progress requires the app to stay open. | Asked what happens after the app closes. | Persist timestamps and resolve progress on return. |
| All proposed drills belong in v1. | Asked for the smallest valuable catalog. | Begin with four representative drills and extend later. |
| A pet must be locked to pitcher or position player. | Asked whether roles are fixed, switchable, or simultaneous. | Every pet develops both tracks simultaneously. |
| Offline-first means no usage measurement. | Challenged the 100 DAU goal against an offline app. | Use consented anonymous analytics without requiring connectivity. |
| The first release should lead with training. | Asked what must happen in the first ten minutes. | Lead with naming and modular personalization.

## Ontology (Key Entities)
| Entity | Type | Fields | Relationships |
|--------|------|--------|---------------|
| Pet | core domain | id, name, appearance, conditions, abilities, activeActivity | Has one Appearance; has Conditions and Ability tracks; performs Drills. |
| Appearance | core domain | bodyPreset, bodyType, color, hair, face, eyes, lips, costumeParts | Belongs to Pet; composed from layered cosmetic options. |
| Drill | core domain | id, category, duration, gains, conditionCosts, resultPresentation | Selected by Pet; creates an Activity. |
| Activity | core domain | drillId, startedAt, completesAt, status, resolvedAt | Belongs to Pet and references one Drill. |
| AbilityTrack | core domain | pitching abilities, position-player abilities | Belongs to Pet; modified by Drill results. |
| Condition | supporting domain | health, mood, energy | Belongs to Pet; affected by training and care actions. |
| Room | UI/domain surface | visible menus, layout, status summary, pet presentation | Displays Pet and launches care/training/customization flows. |
| AnalyticsConsent | supporting | enabled, anonymousId, consentedAt | Controls whether anonymous Events may leave the device. |
| AnalyticsEvent | supporting | type, occurredAt, anonymousId, payloadVersion | Queued locally only after consent. |

## Ontology Convergence
| Round | Key change | Stability |
|------:|------------|-----------|
| 1 | Pet, Appearance, Room, Drill, Ability, and Condition established. | Baseline |
| 2 | Appearance parts and first-session outcome stabilized. | High |
| 3 | AnalyticsConsent and AnalyticsEvent added to reconcile DAU measurement. | Moderate |
| 4 | Drill clarified as asynchronous selection rather than a mini-game. | High |
| 5 | Activity and timestamp-based completion stabilized. | High |
| 6 | Four-drill initial catalog fixed. | High |
| 7 | Ability split into pitching and position-player tracks. | High |
| 8 | Role removed as a permanent Pet classification; both tracks coexist. | High |

## Open Planning Decisions
- Exact drill durations, rewards, costs, caps, and progression curve.
- Exact behavior and v1 depth of Eat, Play, Rest, and Costume after setup.
- Art production pipeline, base resolution, sprite dimensions, animation budget, and final palette.
- Supported minimum/maximum window sizes and exact rearrange/hide behavior.
- Analytics provider, data retention, privacy notice, and network endpoint.
- Application name casing, bundle identifier, versioning, icons, signing certificates, and notarization credentials.
- Target release date and available team capacity.

## Interview Transcript
<details>
<summary>Condensed Q&A (8 rounds)</summary>

### Round 1
**Q:** What must a new player experience in ten minutes?
**A:** Personalize the pet: name it and coordinate presets/costume parts including hair, face, eyes, lips, body presets/types, and color.

### Round 2
**Q:** Is the first release offline/local-first or cloud synchronized?
**A:** Offline/local-first only.

### Round 3
**Q:** How should usage measurement coexist with offline-first behavior?
**A:** Opt-in anonymous analytics.

### Round 4
**Q:** Are drills mini-games, select-and-observe, hybrid, or timed?
**A:** Drills are select-and-observe and run over real-world elapsed time.

### Round 5
**Q:** Does training continue while the app is closed?
**A:** Yes.

### Round 6
**Q:** What is the smallest valuable drill catalog?
**A:** Start with four drills and extend after the first release.

### Round 7
**Q:** Should the stat model be simple, detailed, or role-specific?
**A:** Role-specific.

### Round 8
**Q:** Is the pet's role fixed, changeable, or developed in both directions?
**A:** Both tracks are developed simultaneously.

</details>
