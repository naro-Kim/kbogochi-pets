# D-01 — Game Balance Approval Proposal

- **Status:** DELIVERED SYMBOLIC PROPOSAL — PRODUCT APPROVAL DEFERRED
- **Date delivered:** 2026-08-21
- **Decision owner:** Head Manager
- **Rules implementation owner:** Frontend & Gameplay Engineer
- **Consulted:** UX & Pixel Designer; Tauri/Rust Platform Engineer
- **Approver:** User / Product Owner — pending before visible Stage 4/5 balance
- **Verifier:** QA & Release Verifier
- **Gates:** Does not block G1 contract freeze or Stage 2 scaffold; blocks visible numeric care behavior at G4 and visible drill/progression behavior at G5
- **Sources:** `docs/product/game-system-spec.md` symbolic balance contract and the fixture-only table in `docs/contracts/README.md`

## Proposal boundary

D-01 will approve only numeric gameplay balance: condition/ability ranges and starting values, drill/care durations, eligibility thresholds, gains/costs, Conditioning delta signs, caps, and the prototype progression curve. D-02 already fixes the hybrid-care topology and is not reopened here.

The implementation must consume one versioned `BalanceRules`/catalog profile. React components, Zustand, Rust, schemas, and analytics may validate or transport approved values but must not own alternate formulas or hard-coded balance literals.

## Symbolic approval worksheet

| Group | Symbols / choice requiring Product Owner approval | Proposed invariant before numbers are chosen |
|---|---|---|
| Ranges | `CONDITION_MIN/MAX`, `ABILITY_MIN/MAX` | Finite integers; minimum is lower than maximum; TypeScript clamps exactly once and receipts report requested versus effective deltas. |
| Initial pet | Initial health, mood, energy, five pitching abilities, five position-player abilities | Every initial value lies inside its approved range; both ability tracks coexist; no permanent role lock. |
| Bullpen | Duration, minimum health/energy, velocity/control/movement/stamina gains, health/energy costs, mood delta | Select-and-observe; pitching-focused positive gains; signed costs/deltas remain explicit data. |
| Tee Batting | Duration, thresholds, contact/power gains, reserved throwing delta, health/energy costs, mood delta | Select-and-observe; batting-focused; any zero field is approved explicitly rather than omitted accidentally. |
| Fungo | Duration, thresholds, pitcher-fielding/fielding/throwing/speed gains, condition deltas | Select-and-observe; benefits both tracks; costs remain bounded and visible in results. |
| Conditioning | Duration, thresholds, stamina/speed gains, health/mood/energy signed deltas | Supports shared readiness and endurance; Product Owner must choose whether energy is restored, consumed, or mixed. |
| Eat | Immediate health/mood/energy deltas and any idle eligibility | D-02 topology stays immediate and idle-only; no activity or completion receipt. |
| Play | Duration, thresholds, health/mood/energy deltas | D-02 topology stays timed and mood-focused; uses normal receipt/acknowledgement flow. |
| Rest | Duration and health/mood/energy deltas | D-02 topology stays timed and restorative; uses normal receipt/acknowledgement flow. |
| Progression | Per-action caps, curve/pace, and expected number of sessions to perceive growth | No passive decay, monetization pressure, anti-cheat, injury, economy, or role lock enters this decision. |

## Fixture-backed contract profile

Until product approval, contract and domain tests may use only the canonical fixture profile already published in `docs/contracts/README.md`:

- fixture condition/ability range: `0..100`;
- capped contact example: requested `+5`, effective `+2`;
- capped energy example: requested `-12`, effective `-5`;
- all other drill, care, duration, threshold, and initialization values remain named symbols or explicitly test-local values.

This profile proves serialization, bounds, clamping, receipts, CAS, retry, and fixture parity. It is **not** a recommendation or product balance approval and must never appear as final gameplay copy, release notes, screenshots, analytics meaning, or an unlabeled visible build.

## Stage policy

- **G1 / Stage 2:** May proceed with symbolic APIs, versioned catalogs, validators, adapters, schemas, and fixture-driven tests. D-01 product approval is not a G1 or scaffold prerequisite.
- **Stage 3:** Persistence/personalization fixtures may seed a complete pet under an unmistakable developer/test profile; no claim about balance or progression is allowed.
- **G4:** Before the care loop displays or applies player-facing numeric effects, the Product Owner must approve the care/range/initialization subset and this record must be updated with a versioned table.
- **G5:** Before drills display or apply player-facing durations, thresholds, gains, costs, or progression, the Product Owner must approve the full training subset and Conditioning signs.
- Fixture values must never be promoted by copying them into the production catalog. Approval creates explicit production data with its own version and QA vectors.

## Approval handoff

The Head Manager will present the worksheet as a compact balance table with a smallest-playable recommendation and expected pacing. The Product Owner may approve all values together or approve the G4 care subset before the G5 training subset. Any approval records date, profile version, exact values, affected fixtures, migration impact, and QA retest scope.

