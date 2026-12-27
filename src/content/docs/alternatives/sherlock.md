---
title: Adler vs Sherlock
description: When is Adler a useful Sherlock alternative? Compare native Excel export, JSON input and output, saved reports, and local data handling.
---

**Sherlock** is a good fit if your team works in a terminal and expects
an Excel file. **Adler** is a Rust alternative for teams that want a
browser interface, JSON results, or a Markdown report that explains why
an outcome was uncertain.

*Published by the Adler project. Reviewed 27 December 2026 using
[Sherlock 0.16.2](https://github.com/sherlock-project/sherlock/blob/v0.16.2/docs/README.md)
and [Adler 0.17.0](https://github.com/commit3296/adler/blob/v0.17.0/README.md).*

## Can Adler replace a Sherlock spreadsheet?

If a colleague expects an XLSX workbook, Sherlock can supply it directly.
Adler offers CSV for spreadsheet import. A CSV file contains rows of data
and leaves workbook formatting to the spreadsheet application.

If your existing process reads Sherlock CSV files, compare header names,
the meaning of each result, and missing values using a synthetic example
before changing tools. A shared file extension alone doesn't guarantee
that your import will work.

## Does Sherlock export JSON?

In the [Sherlock 0.16.2 CLI](https://github.com/sherlock-project/sherlock/blob/v0.16.2/sherlock_project/sherlock.py),
`--json` selects an **input** file describing sites. The documented result
files are TXT, CSV and XLSX.

Adler offers three distinct JSON outputs. The choice depends on what the
receiving application reads.

| The application expects | Adler output |
| --- | --- |
| A list of individual outcomes | A JSON array |
| One result at a time | NDJSON, one object per line |
| A summary with evidence and limitations | A JSON report derived from a saved scan |

The [report guide](/investigation-reports/) explains why the saved report
has a different structure from the result array. A program that accepts
one format may reject the other.

## What changes for the reviewer?

Consider a review where one service returned a rate limit. Adler can
preserve that result as `Uncertain` with a reason. A reviewer can then
separate missing evidence from a negative finding. See
[how Adler describes verdicts](/honest-verdicts/).

Keeping that context has a privacy cost. Adler's [web interface](/web-ui/)
stores completed scans locally. Exported reports remain separate files,
so deleting a history entry can leave copies elsewhere. With either
tool, check the destination folder and who has access to it.

This comparison covers documented formats and interfaces. It does not
measure false positives, coverage or speed. See the
[three-tool comparison](/compare/) for licensing and Maigret's graph and
PDF options.
