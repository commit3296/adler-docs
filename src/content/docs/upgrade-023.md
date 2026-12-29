---
title: Upgrading to v0.23.0
description: Update coverage readers, preserve saved scans and replay older reports with the correct version.
---

## Before upgrading

Stop any process that writes to the history directory. Back up the directory
and keep the previous executable with its original replay manifests. Use a
copy of the directory for the first run. See the [installation guide](/install/).

## Check your coverage reader

Run `adler --coverage --format json --top 50` offline. The CLI, Web and
MCP now return coverage schema 2. Update strict consumers before switching.
The Rust method `Coverage::for_selection` continues to emit schema 1.

A default listing contains 2,205 entries. Policy blocks 645 of them,
leaving at most 1,560 before input checks. A top-50 filter selects 40 ranked
entries and leaves a ceiling of 39. These counts describe selection.
The [quality report](/quality/) explains why real-world accuracy remains unknown.

## Read saved reports

Existing scan files remain at schema 5. New native writes use compact JSON.
Private reports retain schema 6. A positive `history_directory_skipped`
counts unreadable or invalid files across the directory. It cannot identify
which records belong to the selected username.

Check `execution.source_interrupted` when interpreting partial results.
A missing result differs from an uncertain observation. Timeline comparisons
stop at incompatible rule revisions. A padded site ID invalidates its group.

Replay manifests now use `saved_report_v6_points_v3_timeline_v3`. To reproduce
an older interpretation, use the original executable, manifest and unchanged
input files. Generating a new report can produce a different timeline.

## Roll back safely

Stop writers. Move the upgraded working directory aside to retain new files.
Restore the previous executable together with the untouched backup, then
replay the original manifest and compare the export with the saved copy.
Resume writes only after the exports match. The
[previous report](/quality/v0.22.0.json) remains available.
