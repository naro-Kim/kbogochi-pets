# Kbogochi Prototype Agent Team

This directory defines the five-agent team for the first playable prototype. The [product specification](../../.omc/specs/deep-interview-kbogochi-pets.md) is the source of product truth; these files define execution ownership.

## Roster and model routing

| Priority | Role | Model | Effort | Primary responsibility |
|---------:|------|-------|--------|------------------------|
| 1 | [Head Manager](head-manager/role-instruction.md) | `gpt-5.6-sol` | `xhigh` | Scope, planning, decisions, integration, release recommendation |
| 2 | [Tauri/Rust Platform Engineer](tauri-rust-platform-engineer/role-instruction.md) | `gpt-5.6-sol` | `high` | Persistence, native security boundary, packaging |
| 3 | [QA & Release Verifier](qa-release-verifier/role-instruction.md) | `gpt-5.6-sol` | `high` | Independent evidence and go/no-go verdict |
| 4 | [Frontend & Gameplay Engineer](frontend-gameplay-engineer/role-instruction.md) | `gpt-5.6-terra` | `high` | React UI, game domain, routes, frontend tests |
| 5 | [UX & Pixel Designer](ux-pixel-designer/role-instruction.md) | `gpt-5.6-terra` | `high` | UX, pixel system, assets, interaction specifications |

`gpt-5.6-sol` is reserved for decisions with broad downstream impact, subtle persistence/security failure modes, and independent release judgment. `gpt-5.6-terra` handles bounded implementation and design production efficiently. Narrow routine follow-ups may use `terra/medium`; any boundary, migration, privacy, or release-risk change escalates to `sol/high` or `sol/xhigh`.

## Reporting structure

```mermaid
flowchart TD
    U["User / Product Owner"] --> HM["Head Manager"]
    HM --> FE["Frontend & Gameplay Engineer"]
    HM --> RP["Tauri/Rust Platform Engineer"]
    HM --> UX["UX & Pixel Designer"]
    FE --> QA["QA & Release Verifier"]
    RP --> QA
    UX --> QA
    QA --> HM
    HM --> U
```

QA is independent: it receives builds and artifacts from authoring roles and reports its verdict to the Head Manager. The Head Manager coordinates work but does not replace the independent approval lane.

## Prototype execution order

1. Head Manager locks the current milestone, open decisions, contracts, and acceptance evidence.
2. UX & Pixel Designer specifies the 320×288 personalization and room vertical slice.
3. Frontend & Gameplay Engineer and Tauri/Rust Platform Engineer agree on versioned types and work in parallel.
4. Authoring roles integrate through explicit asset/native contracts.
5. QA & Release Verifier tests the integrated build and returns defects to the owning role.
6. The fix/verify loop continues until QA provides evidence and the Head Manager reports the release recommendation to the user.

## Assignment template

```text
Role:
Objective:
Source-of-truth spec section:
Inputs and dependencies:
Files/systems in scope:
Files/systems out of scope:
Required output:
Acceptance evidence:
Reviewer/verifier:
Escalate when:
```

## Team rules

- One accountable owner per outcome.
- No silent scope changes or duplicated game rules.
- Every cross-role interface is versioned and documented.
- Implementation and approval remain separate.
- Windows and macOS claims require actual-platform evidence.
- Product, privacy, spending, hiring, and release-waiver decisions return to the user.
