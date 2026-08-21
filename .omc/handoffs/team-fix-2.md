## Handoff: team-fix 2 → team-verify (retest 2)

- **Build under retest**: `codex/first-prototype` at `705f5a5`; native reset fix `81af509` and frontend uncertainty fix `705f5a5`.
- **Frontend fixed**: Retryable native commit I/O retains a byte-equivalent same-ID intent; direct retry test compares all request fields.
- **Frontend fixed**: Expired Eat/Costume outcomes enter explicit `uncertainImmediate` recovery, block mutations, allow read-only reload/exit, and never replay automatically.
- **Native fixed**: `reset_save` refuses incompatible-newer candidates before quarantine/clear and preserves all persistence bytes; corrupt reset remains supported.
- **Evidence**: Frontend typecheck/lint/build pass; 16 frontend tests pass.
- **Evidence**: Cargo fmt/check/clippy pass; 20 Rust tests pass.
- **Decided**: Enter fresh retest 2; source approval depends only on reproducing the three previously open behaviors without regression.
- **Rejected**: Do not reopen platform/release gaps as source defects, and do not upgrade missing Windows/signing/two-process evidence to pass.
- **Remaining gaps**: Windows package/runtime, full packaged macOS workflow, release signing/notarization, two-process race harness, analytics consent UI, full pixel assets, and broader E2E.
- **Retest rule**: Verifier is read-only for production files and must record commands, exact commit, resolved/open dispositions, and a bounded source-prototype verdict.
- **Next owner**: Fresh independent QA verifier (`gpt-5.6-sol`, high).
