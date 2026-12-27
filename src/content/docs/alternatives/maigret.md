---
title: Adler vs Maigret
description: Choose between Maigret and Adler by web interface, graph and PDF support, saved reports, Python or Rust integration, and privacy requirements.
---

**Maigret** and **Adler** both include a web interface and export HTML.
Choose Maigret for a visual graph, XMind files or Python integration.
Consider Adler if you need to compare saved results, share a self-contained
HTML report or read reports through Model Context Protocol (MCP).

*Published by the Adler project. Reviewed 27 December 2026 using
[Maigret 0.6.7](https://github.com/soxoj/maigret/blob/v0.6.7/README.md)
and [Adler 0.17.0](https://github.com/commit3296/adler/blob/v0.17.0/README.md).*

## Which report should you hand over?

| What the recipient wants | Documented option |
| --- | --- |
| An interactive graph in a browser | Maigret's web interface and D3 graph export |
| A PDF for a document archive | Maigret's optional PDF support |
| A mind map for XMind | Maigret's XMind export |
| Markdown for a review ticket | Adler's saved investigation report |
| An HTML file that displays without JavaScript or remote avatar requests | Adler's self-contained HTML report |
| Newline-delimited JSON for another application | Both projects support NDJSON |

[Maigret's installation notes](https://github.com/soxoj/maigret/blob/v0.6.7/README.md#installation)
list extra dependencies for PDF generation, including graphics libraries on
Linux and macOS. If PDF is mandatory, check those requirements before
choosing a deployment environment.

An [Adler investigation report](/investigation-reports/) includes the
summary, evidence, confidence reasons and limitations of a saved scan.
Its JSON format has a schema version. In Adler 0.17.0 that version is
**5**. A consumer expecting a stream of individual results needs a
different parser for the report.

## Python, Rust or MCP?

Maigret provides a [Python library](https://maigret.readthedocs.io/en/latest/library-usage.html).
Adler provides [a Rust library](/embedding/) and a built-in
[MCP server](https://github.com/commit3296/adler/blob/v0.17.0/adler-mcp/examples/README.md).
If the recipient simply needs to read a report, an exported file avoids
granting an application access to a running service.

## Where does the data go?

Maigret's optional AI summary sends report content to the configured
model endpoint. The [Maigret documentation](https://github.com/soxoj/maigret/blob/v0.6.7/README.md)
describes this transfer. Review the endpoint's retention policy before
using it with sensitive records.

Adler stores finished web scans on disk and can share saved reports with
an MCP client. That client may have its own storage or model provider.
Check [which records Adler retains](https://github.com/commit3296/adler/blob/v0.17.0/docs/privacy-retention.md)
and which records the client keeps.

We compared documented features. We have no common benchmark for detection
accuracy or speed. Graph edges and confidence scores need human review.
For native spreadsheet output, see [Sherlock alongside both tools](/compare/).
