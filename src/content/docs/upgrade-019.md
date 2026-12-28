---
title: Preparing for v0.19.0
description: Preview the migration from Adler v0.18.0. Check saved history, Web and MCP clients, shared caches and custom registry files.
---

**Release candidate preview.** The [installation guide](/install/) covers
stable v0.18.0. This page describes changes under review for v0.19.0.

Existing schema 5 scans need no conversion. Before testing a candidate,
back up the history directory and use a separate copy for testing. Keep
the original filenames. If you need an exact record of an earlier
[report](/investigation-reports/), save the export as well.

## Saved history and reports

A report now includes observations of the same username through the selected
scan. Later scans no longer change it. Adding an older scan or pruning
earlier history can still change a regenerated report. Creation time
determines the cutoff, with scan ID breaking ties in ascending order.

The CLI, Web UI and MCP read regular `<scan_id>.json` files whose names
match the ID inside. They accept versions 1 through 5 and unversioned
legacy records. Reads leave the files unchanged. A copy cannot increase
confidence. Lists skip invalid or unreadable records, while opening an
invalid record directly returns an error.

MCP clients using `get_scan_history` or `adler://scans/recent` should
read `started_at` as the UTC creation time. An undated legacy scan has
a null timestamp. The `skipped` count covers the entire directory before
filtering by username or limiting results.

## Gaps in observations

Suppose a site had a confirmed match. How you interpret a later scan now
depends on the recorded verdict.

| Next observation | Timeline | Watch snapshot |
| --- | --- | --- |
| Site omitted | No disappearance | Keep the match |
| Uncertain, including a deadline | No disappearance | Keep the match |
| Explicit negative | Record a disappearance | Drop the match |

A match after a gap alone produces no reappearance. A match following an
explicit negative does. In two-scan comparisons, `removed_found` also
requires an explicit negative. These events describe recorded verdicts.
They cannot establish whether someone deleted an account.

## Web clients

If you use the [Web API](/web-ui/#json-api), handle both terminal states.
Close the event stream on either terminal event, including during replay.

| Polling status | Final SSE event | What the client can use |
| --- | --- | --- |
| `finished` | `done` | Aggregate result, even when the total is zero |
| `cancelled` | `cancelled` with `{}` | The polling snapshot can contain partial rows and elapsed time |

A cancelled scan has no summary. Adler excludes it from saved history and
rejects report exports and retries for that scan. A refilter can cancel
the previous scan. The Web UI's **Stop** button only disconnects the
viewer, so the running scan can still be resumed.

If a new request returns HTTP 429 with `scan_capacity`, wait for an
active scan to finish before submitting again.

## Shared cache

Update all writers that share the same cache path together. Keep
`<path>.lock` and `<path>.generation` alongside the cache while writers
are active. After a successful clear, an older writer with pending updates
gets an error on save. Reload the cache before collecting fresh results.

## Custom registries

The [v0.18.0 default list](/site-registry/#how-many-entries-are-listed-by-default)
contains 2,213 entries. The candidate lists **2,205** by default because
eight more entries inherit restrictions from overlapping records or
aliases. Both versions have 2,246 enabled entries. These counts describe
visibility. They do not measure live detection accuracy.

Custom files now undergo metadata checks before merging, even for rows
that a collision would discard. Omit unknown optional values instead of
writing JSON `null`.

| Field | Check before upgrading |
| --- | --- |
| `known_present` | Keep a nonblank string or a nonempty array of nonblank strings. |
| `known_absent`, `source` | Remove blank values. |
| `tags` | Trim each label, remove exact duplicates and keep each label on one line. |
| `disabled_reason` | Supply a nonblank reason only when `disabled` is true. Remove it when re-enabling a row. |
| `popularity` | Use an integer from 1 through 4,294,967,295. Omit unknown ranks. |
