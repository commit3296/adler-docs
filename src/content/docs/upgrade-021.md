---
title: Testing v0.21.0-rc.1
description: Compare the Adler release candidate with v0.20.0 using a private copy of saved history. Check uncertainty, execution totals, scores and replay before rolling back.
---

**v0.21.0-rc.1 is a release candidate.** The [stable installation guide](/install/)
still covers v0.20.0. If you have a candidate build, keep it separate from
your stable executable. Check the version, commit, target and features with
`--version` before testing.

## Compare saved reports

Stop writers and back up the scan directory, cache, watch baselines and any
reports or manifests you need to preserve. Work in a new private directory.
Use a disposable copy of your scan directory named `history` and keep exports
outside it. Reading the JSON does not require a conversion.

In this POSIX shell example, `STABLE` and `RC` hold the paths to the two
executables. Set `SCAN_ID` to an existing scan filename without the
`.json` extension. The commands read local history only.

```sh
set -eu
umask 077
"$STABLE" --version
"$RC" --version
"$STABLE" --scans-dir history --report-scan "$SCAN_ID" \
  --report-format json --report-manifest stable-inputs.json > stable.json
"$RC" --scans-dir history --report-scan "$SCAN_ID" \
  --report-format json --report-manifest rc-inputs.json > candidate.json
"$RC" --scans-dir history --replay-manifest rc-inputs.json \
  --report-format json > replay.json
cmp candidate.json replay.json
```

The last comparison should be silent. Stop if it fails. Each version
rejects the other version's manifest with
`incomplete replay: unsupported manifest or interpretation`. The report
schema stays at 5, but the points model changes from 2 to 3 and timeline
interpretation changes from 1 to 2. Exact replay requires the matching
reader and byte-identical inputs.

Inspect both reports separately. Identical inputs can produce different
reports under different interpretations. Keep manifests and exports
private. For a counts-only export, use
[redacted reports](/upgrade-020/#share-counts-only).

## Update clients

| Area | What to check |
| --- | --- |
| Uncertainty | A neutral result now has reason `inconclusive_evidence`. A saved negative carrying a deadline becomes `uncertain` with `invalid_saved_outcome`. |
| Unknown reasons | Allow `unknown_historical` in private JSON. Display a generic warning and keep the payload private. |
| CSV and MCP | Read the CSV reason as a code. MCP scan tools expose `reason_code` and `reason_category`. Keep translated labels out of program logic. |
| Scores | Model 3 counts duplicate signal descriptions once after normalizing whitespace and case. Keep `legacy_score` and `legacy_model_version` separate from the recalculated score. |
| History | A gap or conflicting observations do not establish that an account disappeared. Use the latest snapshot after reconnecting and reload on a stale retry revision. |

The Web and MCP `summary` counts returned rows. The `execution` object
counts distinct sites. A finished scan may contain unresolved results.

```text
selected = completed + unresolved + cancelled + unreturned
```

Keep `excluded` outside the sum. It can be null when the original catalog
size is unknown. A cancelled or missing site has no verdict. If the Web
stream reports `history_unavailable`, scoring omitted historical context.

## Limits of this candidate

The [quality preview](/quality/#v0210-preview) describes an earlier
development revision. Its synthetic checks do not establish live accuracy,
availability or account ownership. Policy reviews do not supply validation
dates. Shared-host history measurements include connection timeouts.
Performance targets remain open pending dedicated-host testing.

## Roll back to v0.20.0

Export any in-memory work, stop candidate writers and retain the test
directory separately. Restore the stable executable and original backup
together. Use the unchanged stable inputs with the original manifest.

```sh
"$STABLE" --scans-dir history --replay-manifest stable-inputs.json \
  --report-format json > restored.json
cmp stable.json restored.json
```

Use a fresh copy of the original history for this check if you made edits
during testing. If replay fails, verify the executable version and the
original input files before proceeding. A manifest cannot restore missing
files. See [v0.20.0 replay and retention](/upgrade-020/#reproduce-a-private-report).
