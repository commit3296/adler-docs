---
title: Upgrading to v0.22.0
description: Compare private reports from v0.21.0 and v0.22.0, count policy blocks once, recognize incomplete scans and restore the original reader.
---

Use a separate working copy for [v0.22.0](/quality/#v0220-archive) and see the [current report](/quality/). The [preview](/quality-preview/) remains available for comparison.
The [v0.21.0 release](https://github.com/commit3296/adler/releases/tag/v0.21.0) remains the rollback target.

## Preserve the original state

1. Stop the CLI, Web server, MCP server, scheduled jobs and other writers.
2. Save the known-good v0.21.0 executable, configuration, scan history,
   cache, watch baselines, private exports and manifests in a private
   snapshot. Record file digests and the output of `--version` for both
   binaries. A manifest alone cannot recover lost files.
3. Keep the snapshot untouched. Copy the history into a fresh private
   directory named `history`. Run the checks from its parent directory.
   Keep exports outside `history`.

In this POSIX shell example, `OLD` and `NEW` point to the v0.21.0 and
v0.22.0 executables. Set `SCAN_ID` to a saved filename without its
`.json` extension. These commands read local history.

```sh
set -eu
umask 077
"$OLD" --version
"$NEW" --version
"$OLD" --scans-dir history --report-scan "$SCAN_ID" \
  --report-format json --report-manifest old-inputs.json > old.json
"$NEW" --scans-dir history --report-scan "$SCAN_ID" \
  --report-format json --report-manifest new-inputs.json > new.json
"$NEW" --scans-dir history --replay-manifest new-inputs.json \
  --report-format json > replay.json
cmp new.json replay.json
```

Stop on a mismatch. Each reader needs its own manifest and byte-identical
inputs. Adler v0.22.0 uses `saved_report_v6_points_v3_timeline_v2`.
The saved file schema stays at 5. An older reader may miss the optional
`interrupted` flag. Keep private reports, manifests and original files
out of shared logs.

## Count a blocked entry once

Run `"$NEW" --coverage` without a username for a local selection count.
CLI and Web use the combined catalog by default. To compare with MCP,
use `"$NEW" --no-wmn --coverage` with equivalent filters. Web startup
filters also limit later selections.

One listed entry uses plaintext HTTP and has an unsupported constraint.
It contributes to both reason counts and subtracts only one entry from
the ceiling. For the default combined selection, 638 plaintext blocks
plus 8 constraint blocks minus 1 overlap give 645 distinct blocks.
That leaves at most 1,560 of 2,205 listed entries before further checks.
Actual availability remains unknown.

## Recognize an incomplete report

Private report readers need support for schema 6. Read `summary.total`
for returned rows and `execution` for distinct sites. The following
example shows a selection of 100 with a single conclusive result.

```json
{
  "summary": { "total": 1 },
  "execution": {
    "status": "incomplete",
    "selected": 100,
    "completed": 1,
    "unresolved": 0,
    "cancelled": 0,
    "unreturned": 99,
    "excluded": null
  }
}
```

Those 99 missing results have no verdict. Add completed, unresolved,
cancelled and unreturned counts to check the selection. Exclusions sit
outside that sum. A null exclusion count means the original catalog size
is unknown. If an older report omits `execution`, keep its scope unknown.
Redacted totals alone cannot establish completion.

## Roll back to v0.21.0

Stop all writers again. Preserve v0.22.0 writes and exports separately.
Restore the original executable and snapshot together. Verify the binary
version and all saved digests against the pre-test record. In the same
private working directory, point `history` at a clean copy of the restored
history and replay the **original** manifest.

```sh
"$OLD" --version
"$OLD" --scans-dir history --replay-manifest old-inputs.json \
  --report-format json > restored.json
cmp old.json restored.json
```

Verify that the expected scans are present and readable before restarting
writers. If the comparison fails, keep both snapshots and investigate
the executable, manifest and input digests before resuming.
