# Prototype QA evidence

This directory is the QA-owned source for requirements traceability, execution evidence, platform reports, and release-verification results.

The current Stage 1 artifact is [`acceptance-matrix.md`](acceptance-matrix.md). It maps all PRD `AC-01`–`AC-23` and game-system `GS-AC-01`–`GS-AC-16` criteria before implementation begins. It is a test design, not test execution evidence and not a G1 approval.

## Current pixel-asset evidence boundary

The checked-in asset inventory can support source-level verification of paths, PNG dimensions, transparency/opacity, palette constraints, and material edge-repeat properties. See `../design/asset-manifest.json` and `../design/asset-integration.md`.

The modular appearance flow has an independent
[accepted source/browser verification](appearance-ui-source-browser-verification.md)
covering the exact 320×288 scroller, pinned actions, 31 automated tests,
manifest-backed idle composition, and `(160,152)` player baseline. That report
explicitly excludes packaged Windows/macOS, screen-reader sessions, and real
image-decoder failures.

Those checks do not prove that a specific app build imports every intended asset, renders at integer positions, preserves accessible labels, or looks correct at OS display scales. Record those claims as `A-UI`/`M-DEV` for the exact build, and as `P-WIN`/`P-MAC` only after testing the packaged artifact on the named platform. Source sheets, concept art, and contact sheets are design references—not runtime or packaged-app screenshots.

## Evidence rules

1. Record the exact build ID or fixture/contract version before changing a row from `NOT RUN`.
2. Use only `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, or `WAIVED`. A waiver requires a Product Owner decision link and the precise unverified risk.
3. Attach reproducible evidence: command, exit code, environment, tester, date, and a repository-relative path or immutable CI/artifact link.
4. Do not combine results from different builds in one result cell. A retest uses a new row in the execution log or clearly records both build IDs.
5. Browser or source evidence does not count as packaged Windows/macOS evidence. Windows claims require actual Windows results; macOS claims require actual macOS results.
6. The author of an implementation cannot approve that same work. QA owns execution status and the release verdict; the Head Manager may check matrix coverage but cannot replace QA evidence.
7. Tests use injected clocks, fixed IDs, and temporary app-data directories. Timed tests never sleep or touch production user data.

## Evidence labels

| Label | Evidence class |
|---|---|
| `A-DOM` | Pure TypeScript domain test |
| `A-CON` | Shared `docs/contracts/**` fixture accepted/rejected identically by TypeScript and Rust |
| `A-APP` | Application/store integration test |
| `A-UI` | React component/behavior test |
| `A-E2E` | QA-owned Playwright workflow under `tests/e2e/**` |
| `A-RUST` | Rust native/unit/integration or process-harness test |
| `M-DEV` | Manual workflow on a development build; never substitutes for packaged-platform evidence |
| `P-WIN` | Manual or harness evidence on the exact packaged Windows artifact |
| `P-MAC` | Manual or harness evidence on the exact packaged macOS artifact |
| `R-CODE` | Ownership/code-structure review; supporting evidence only unless a criterion explicitly calls for review |

## Evidence file convention

Store later execution material under `docs/testing/evidence/<build-id>/` and defects under `docs/testing/defects/`. Suggested platform report names are `windows-<build-id>.md` and `macos-<build-id>.md`. Every defect must include severity, owner, environment, build/contract version, exact steps, expected and actual behavior, evidence, and retest status.

## Gate interpretation

- **G1:** requires the approved D-09 single-instance mechanism and executable two-process test contract, not a claim that the runtime already passes.
- **G2:** requires the native two-process harness to prove one writer on each then-available target environment.
- **G7:** requires the same behavior on actual packaged Windows and macOS release candidates.
- **G8:** requires completed evidence for the exact release-candidate build IDs and an independent QA verdict.

An unavailable target platform is recorded as `BLOCKED`, not inferred as `PASS`.
