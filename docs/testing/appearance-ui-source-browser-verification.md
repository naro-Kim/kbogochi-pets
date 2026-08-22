# Appearance UI — Source/Browser Verification

## Verdict and evidence boundary

- **Result:** PASS
- **Acceptance:** accepted
- **Evidence class:** source-browser-verified (`A-APP`, `A-UI`, browser geometry)
- **Reviewed implementation:** modular renderer `aecbc0b1d18d19bbd691da381ffddd229c988b77`; refined assets `33b14ae07f3a52d628ccdafe442e8cfff5acc35b`; native-size scrolling fix `b26bf0c586244800c4593a657af409b124510f4e`
- **Verifier:** independent integrated UI verifier
- **Date:** 2026-08-22 KST

The compact-only refined appearance flow is accepted for the checked-in source and browser-development surface. This verdict covers Setup customization and review, idle Room, Costume, manifest-backed composition, atomic fallback behavior exercised by component tests, and exact 320×288 layout geometry. It is not a packaged desktop or release verdict.

## Integrated evidence

| Check | Result | Evidence |
|---|---|---|
| Logical canvas | PASS | Browser surface remains exactly 320×288 logical pixels at native scale. |
| Setup scrolling | PASS | Appearance options occupy a keyboard-scrollable region; Back and Review are a sibling pinned action row rather than sticky children that obscure content. |
| End reachability | PASS | Pressing End reaches `scrollTop = 87`, proving the bottom of the option region is reachable at the exact native canvas size. |
| Costume controls vs actions | PASS | All Costume controls remain within vertical coordinates `y=182..248`; the pinned action row begins at `y=260`, leaving the controls fully above it. |
| Modular appearance contexts | PASS | Setup, review, idle Room, and Costume use the same manifest-backed composition resolver. |
| Room placement | PASS | The modular player baseline resolves to logical canvas `(160,152)`. |
| Activity/result boundary | PASS | Active training/play/rest and result-ready presentation retain accepted 96×96 whole-character sprites. |
| Automated application tests | PASS | 31/31 tests pass across five test files. |
| Refined static visual review | PASS | Visual-verdict score 92. |
| Exhaustive appearance QA | PASS | 1,728/1,728 selections; 1,728 unique hashes; 216/216 pairwise values; 28 visual rows; zero indistinguishable option pairs. |
| Aggregate identity | PASS | `030447162d8df36b9c7fc7b4e4f5a7f8384b3a6fe3f8f7b41a6f8ab21c9328f7`. |

The exhaustive asset evidence is [Appearance Phase A QA](../design/asset-prompts/appearance-phase-a-qa.md). ImageGen provenance and the refined palette are recorded in [Appearance Refined Style v2](../design/asset-prompts/appearance-refined-style-v2.md).

## Explicitly unverified

- **Packaged Windows:** no exact packaged Windows artifact was used for this appearance acceptance.
- **Packaged macOS:** no exact packaged macOS artifact was used for this appearance acceptance.
- **Screen-reader workflow:** semantic source and component behavior exist, but no VoiceOver, NVDA, JAWS, or equivalent end-to-end session was run for this gate.
- **Real image decode failures:** component tests exercise failure state transitions and atomic silhouette behavior, but no browser/OS image decoder was forced to fail on a corrupt or unsupported real file.

These gaps do not reopen the source/browser appearance PASS. They remain separate platform and assistive-technology evidence requirements and must not be inferred from this report.
