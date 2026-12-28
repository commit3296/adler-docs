---
title: v0.20.0-rc.1 release notes and migration
description: Preview changes to saved reports, verdict points, private replay, Web and MCP clients. Test a copy of v0.19.0 history and roll back safely.
---

This page covers the **release candidate**. The [stable installation
guide](/install/) still targets v0.19.0. Run `adler --version` to check
your binary before trying these options.

## What changes

- The CLI, Web and MCP recalculate saved totals from the same outcomes.
  A report with one found row and a stored count of nine now shows one
  and flags the disagreement. Unknown dates stay outside timelines.
- A completed Web scan shows whether it was saved. Retrying a row can
  detect conflicting edits. Returning to a different scan discards late
  updates from the previous view.
- Scores describe one site's verdict in points. Access method and
  earlier observations no longer increase the score. Explicit verification
  remains unknown.
- Private manifests let you reproduce a report. Redacted reports let
  you share aggregate counts. English and Russian are available for the
  main scan, history and report views. Some details remain in English.
- The bundled registry tracks stable IDs and rule revisions across 2,575
  source records. The 264 overlaps leave 2,311 entries, including 65
  disabled and 41 restricted by default. The default list still has 2,205
  entries. Validation dates remain unknown. These figures describe coverage.
  Live accuracy was not measured.

## Test a copy first

Export any unsaved work. Stop writers and back up the history directory,
cache and watch baselines. Preserve filenames and save existing reports
if their exact historical interpretation matters.

History usually lives under `$XDG_CACHE_HOME/adler/scans/` or
`$HOME/.cache/adler/scans/`. Without either environment variable, look
in `adler-scans/` under the working directory. The cache normally sits
beside the scans directory, with a separate `watch/` folder beside the
cache file. Both paths can be overridden.

Use a private test directory. In the following examples, `history/`
is a copy of your saved scans and `demo` stands for the ID of a
synthetic record named `demo.json`. Use the same directory for each step.

```sh
adler --scans-dir history --cache-path cache.json --inventory
adler --scans-dir history --cleanup-preview history
adler --scans-dir history --report-scan demo --report-overview en
```

Inventory and preview are read-only. The output includes local paths.
Other preview scopes are `cache` and `watch`. Use `--report-overview ru`
for Russian. The overview can contain sensitive data.

Upgrade all writers together. Keep the cache generation and lock files,
the history directory's `.history.lock` and each watch snapshot's
`.json.lock` in place. If watch rejects a damaged snapshot, back it up
before moving or repairing it.

## Reproduce a private report

Choose new filenames outside the history directory. The following example
uses a POSIX shell. Stop if any command fails.

```sh
umask 077
adler --scans-dir history --report-scan demo --report-manifest inputs.json --report-format json > original.json
adler --scans-dir history --replay-manifest inputs.json --report-format json > replay.json
cmp original.json replay.json
```

A normal report can change when an earlier scan is added or pruned.
The private manifest pins the selected files by ID, content digest and
revision. Replay ignores unrelated additions. Missing or modified inputs
stop replay. Keep the originals separately, since retention still applies.
The manifest contains sensitive IDs, has no encryption or signature and
cannot restore deleted files.

## Share counts only

```sh
adler --scans-dir history --report-scan demo --redacted --report-format json
```

JSON contains `redacted: true`, `replayable: false` and four counts
(`total`, `found`, `not_found`, `uncertain`). Markdown and HTML also
support redaction. In Web, select redaction in the report panel or request
`GET /api/scan/demo/report?format=json&redacted=true`.
**Separate JSON and CSV row downloads still contain identifiers.**

For a fresh in-memory Web session, use `adler --web --ephemeral`. Existing
history stays on disk and is ignored. One-shot and batch runs also support
`--ephemeral`. It disables the result cache and browser backends. Watch,
audit logs, doctor and MCP cannot run in this mode. Shell history,
external logs, browser preferences, network requests and your exports
remain outside its scope.

## Update Web, MCP and Rust clients

| Surface | Migration |
| --- | --- |
| History and reports | Both schemas stay at 5. Saved scans also accept unversioned records and schemas 1–4. Reads leave JSON files unchanged. Allow new optional fields. |
| Saved reports | Use `revision` to compare the source before history annotations. Warn on `summary_mismatch: true`. An absent diagnostic flag means false. |
| Time | Treat `undated: true` as unknown even if a numeric fallback is present. A dated record at epoch zero remains valid. MCP history can have null `started_at`. |
| Confidence model 2 | Display `score` in points from 0 to 100. Treat `legacy_score` separately. A historical `verified` label does not prove ownership. |
| Reuse | Accept `fresh`, `reused` and `unknown` for `origin`. A repeated `observation_id` links reused data. Some rows omit it. |
| MCP | The `adler://scans/{id}` resource shows interpreted summary, confidence and clusters. Read the original JSON file for raw values. |
| Rust | Update literals for `ConfidenceScore`, `InvestigationReport`, `PersistedScan`, `ConfidenceRow` and `ScanHistoryRow`. Prefer `InvestigationReport::builder` when constructing reports. |

Close the event stream on either `done` or `cancelled`. On completion,
inspect `storage_status`. A `saved` result is subject to retention.
For `ephemeral` or `write_failed`, export the result before eviction
or shutdown. A reconnected stream may show a newer revision.

Send the displayed `revision` with `site` to `POST /api/scan/{id}/retry`.
Reload on HTTP 409 `revision_conflict`. Omitting the revision leaves edits
made before the request undetected. HTTP 500 `history_write_failed`
leaves the previous saved record intact.

## Roll back

Export in-memory changes and stop the candidate. Keep its files separate.
Reopen your original backup with [v0.19.0](/upgrade-019/). Compare a known
report with its earlier export. Try candidate-created files separately
on a disposable copy before combining histories. Earlier versions can
interpret identical source data differently.
