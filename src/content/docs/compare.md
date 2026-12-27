---
title: Adler vs Sherlock vs Maigret
description: Compare three open-source username search tools by spreadsheet support, web interfaces, report formats, Rust and Python integration, and data retention.
---

For an Excel workbook, choose **Sherlock**. For an interactive results graph
or a PDF report, consider **Maigret**. For a Rust library or a built-in
Model Context Protocol (MCP) server that can read saved reports, consider
**Adler**.

*Published by the Adler project. Reviewed 27 December 2026 against the
versions linked below.*

## What each project ships

| Tool | Interfaces | Selected outputs |
| --- | --- | --- |
| [Sherlock 0.16.2](https://github.com/sherlock-project/sherlock/blob/v0.16.2/docs/README.md) | Python command-line tool | TXT, CSV, XLSX |
| [Maigret 0.6.7](https://github.com/soxoj/maigret/blob/v0.6.7/README.md) | Command line, web UI with a graph, Python library | CSV, JSON, NDJSON, HTML, XMind, optional PDF |
| [Adler 0.17.0](https://github.com/commit3296/adler/blob/v0.17.0/README.md) | Command line, web UI, HTTP API, Rust library, MCP server | CSV, JSON, NDJSON and HTML for scan results. Markdown, JSON and HTML for saved reports |

These are first-party features. Community wrappers and hosted services may
offer different interfaces. The table lists examples, so an omitted format
doesn't imply that a tool lacks it.

## Which differences matter?

- **Spreadsheet review.** Sherlock writes a native Excel workbook. All three
  projects support CSV. If a shared spreadsheet template already works, check
  its required columns before switching tools. [Compare Adler and Sherlock](/alternatives/sherlock/).
- **Visual review.** Both Maigret and Adler have a web UI. Maigret presents
  relationships as a graph. Adler lets a reviewer inspect evidence and
  compare a saved scan with an earlier one. [Compare Adler and Maigret](/alternatives/maigret/).
- **Software integration.** Maigret documents a Python library. Adler
  publishes [a Rust library](/embedding/) and exposes
  [saved reports through MCP](/investigation-reports/). Check which
  interface your application already supports before adding another service.

## Privacy and licensing

All three tools can place account information in exported files. Consider
who can read those files and when you will delete them. Adler also stores
completed web scans locally. Its MCP server can read that history. Review
[Adler's retention policy](https://github.com/commit3296/adler/blob/v0.17.0/docs/privacy-retention.md)
before connecting a client.

The code in [Sherlock](https://github.com/sherlock-project/sherlock/blob/v0.16.2/LICENSE),
[Maigret](https://github.com/soxoj/maigret/blob/v0.6.7/LICENSE) and
[Adler](https://github.com/commit3296/adler/blob/v0.17.0/LICENSE) uses the
MIT license. Adler bundles supplementary WhatsMyName data under
[CC BY-SA 4.0](https://github.com/commit3296/adler/blob/v0.17.0/LICENSE-CC-BY-SA-4.0).
Review the data license separately if you redistribute the registry.

## How we compared the tools

We reviewed the tagged documentation and licensing files linked above.
We did not run a shared benchmark. Registry sizes count entries, while
availability and accuracy depend on site behavior and the test sample.
We cannot rank speed or accuracy from these sources. A matching username
alone cannot establish who owns an account.
