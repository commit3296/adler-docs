---
title: Usage
description: Common CLI flags grouped by intent — filtering, output, reports, network, browser, cache, batch, enrichment, and MCP.
---

<p class="audience-badge audience-operator">For operators · running scans</p>
<span class="type-chip type-reference">Reference</span>

`adler <username>` scans the embedded registry; everything else is a
knob. Text output shows Found and Uncertain rows by default and hides
NotFound — pass `--all` for the full list. Results stream into a terminal
as they resolve; piped output is collected and ordered. For a browser
view, pass `--web` (see [Web UI](/web-ui/)).

`adler --help` has the complete flag reference; the buckets below cover
the common ones by intent.

## First JSON result

Preview the base catalog offline without a username or saved history.

```bash
adler --no-wmn --coverage --format json
```

Check for exit 0 before parsing stdout. Expect `schema_version` 2,
`catalog` set to `base`, and `listed` equal to `policy_blocked` plus
`eligible_ceiling`. The ceiling is an upper bound before input checks.
Omitting `--no-wmn` selects the combined catalog by default.

## Exit codes for scripts

| Mode | Exit 0 | Exit 1 | Exit 2 |
| --- | --- | --- | --- |
| Coverage | Valid preview, including an empty selection | Unused | Invalid options or unreadable catalog |
| List sites | Sites listed | Unused | No matching enabled sites or command error |
| Single scan | At least one found row | No found row | Command error |
| Batch scan | At least one found row across all inputs | No found row across the batch | Command error |
| Saved report | Export succeeded, even for an incomplete review | Unused | Failed to load or export |
| Doctor health check | No failures | One or more failures | Command error |

Exit 1 on a scan also covers a run where every row is uncertain.
Read individual verdicts. Never infer that every site returned a
negative or that the scan completed from the exit code. Keep stderr
separate and discard partial output if the command fails.

## Filtering

```bash
adler --only github,gitlab alice         # restrict to matching site names
adler --exclude reddit alice             # drop matching site names
adler --tag social,dev alice             # filter by tag(s)
adler --tag region:ru alice              # by region tag
adler --exclude-tag bot-protected alice  # skip login-walled sites
adler --list-sites --only git            # discover filter terms (no scan)
adler --list-tags                        # show all tags + counts
```

## Output

```bash
adler --format json alice > out.json     # JSON array
adler --format ndjson alice              # one JSON object per line (jq-friendly)
adler --format csv alice > out.csv       # spreadsheet table
adler --format html alice > out.html     # self-contained HTML report
adler --report-scan <ID> > report.md     # Markdown investigation report
adler --report-scan <ID> --report-format json > report.json
adler --report-scan <ID> --report-format html > report.html
adler --all alice                        # include NotFound rows
adler -q alice                           # quiet: only Found URLs
adler --explain alice                    # show which signal produced each verdict
adler --color never alice                # disable colors (also honors NO_COLOR)
```

| Mode | JSON | NDJSON |
| --- | --- | --- |
| Single scan | Array of outcomes | One outcome per line |
| Batch scan | Array of `{"username": "...", "results": [...]}` groups | One outcome per line with an added `username` |

Scan NDJSON has no final summary record. Reject a truncated line. Even
a clean end of stream cannot tell you how many sites were selected.
For a saved review, read the private schema 6 report's `execution`
when present. It counts distinct sites, while `summary` counts rows.
Keep `unresolved` observations separate from `cancelled` or `unreturned`
work. If execution is missing, completion is unknown. See
[Investigation reports](/investigation-reports/).

## Network & sessions

```bash
adler --concurrency 64 alice             # in-flight probes (default 32)
adler --max-rps 5 alice                  # cap total request rate
adler --proxy socks5://host:1080 alice   # single proxy for everything
adler --proxy-pool pool.toml alice       # per-site geo/IP-type routing
adler --sessions sessions.toml alice     # operator-supplied sessions
adler --tor alice                        # local Tor SOCKS proxy
adler --rotate-ua alice                  # rotate User-Agent per request
```

See [Access engine → Egress pool](/access-engine/#egress-pool-geo-routing)
for how `--proxy-pool` interacts with the registry's per-site `access`
policies, and [Access engine →
Sessions](/access-engine/#sessions-reach-login-walled-sites)
for the session TOML format.

For TLS-fingerprint-blocked sites, build with `--features impersonate`
(see [Access engine → TLS-fingerprint
impersonation](/access-engine/#tls-fingerprint-impersonation)).

## Browser & cache

```bash
adler --browser-backend local alice          # headless Chrome for bot-protected
adler --browser-backend browserbase alice    # Browserbase cloud session
adler --browser-budget 20 alice              # cap browser-routed probes (default 50)
adler --no-browser alice                     # off for this run

adler --escalation-budget 50 alice           # automatic escalation cap (default 30)
adler --no-escalation alice                  # cheap-path verdicts only

adler --no-cache alice                       # bypass the result cache
adler --cache-ttl 86400 alice                # custom TTL (default 3600 s)
adler --cache-clear                          # drop the cache
```

Cache lives at `~/.cache/adler/`. The browser backend and automatic
escalation are described in [Access engine → Browser backend](/access-engine/#browser-backend)
and [Access engine → Automatic escalation](/access-engine/#automatic-escalation).

## Batch & enrichment

```bash
adler --input users.txt                      # batch many usernames, grouped output
adler --watch alice                          # diff vs last run; new/removed
adler --watch --interval 3600 alice          # keep watching
adler --enrich alice                         # extract name/bio/avatar
adler --avatar-hash --format json alice      # opt-in avatar hash evidence
adler --correlate alice                      # group accounts by signal overlap
adler --permute aggressive alice             # search spelling variants
adler --completions zsh > _adler             # shell completions
```

`--avatar-hash` only runs after profile enrichment has found avatar URLs.
It fetches images through bounded size/type/timeout checks and stores a
versioned perceptual hash such as `dhash64_v1:...`; raw image bytes are
not written to scan artifacts, reports, Web API responses, or MCP
payloads. Avatar hash matches are supporting identity evidence, not a
standalone hard merge.

## Investigation reports

Finished scans persisted under `~/.cache/adler/scans/` can be rendered
as case files:

```bash
adler --report-scan scan_123                         # Markdown, default
adler --report-scan scan_123 --report-format json    # direct InvestigationReport JSON
adler --report-scan scan_123 --report-format html    # local/offline HTML case file
```

Reports combine the scan summary, found accounts, high-confidence
accounts, signal evidence, normalized profile evidence, confidence
reasons, identity clusters, timeline events, and limitations. JSON is
the direct `InvestigationReport` shape; Markdown and HTML are renderers
over the same model. Report generation applies the same read-time
historical confidence overlay as persisted Web/MCP views and does not
rewrite the stored scan artifact. The dedicated
[Investigation reports](/investigation-reports/) guide covers CLI,
Web API, MCP, privacy, and troubleshooting details.

## Doctor

The registry's detection signals occasionally rot — a site changes its
response markup, or its known-present test account gets deleted. The
doctor probes both halves of every signal (a known-present user must
resolve to `Found`, a random nonsense user must not) and reports any
site whose detection no longer holds.

```bash
adler --doctor                              # check every site
adler --doctor --only github,gitlab         # subset
adler --doctor --fix --only patreon         # propose a corrected signature
adler --doctor --suggest-known-present      # find candidate users for stale entries
adler --doctor --suggest-extract            # derive extract blocks from OpenGraph; since v0.11.6
adler --doctor --fix --apply --sites overrides.json --yes  # patch signals in place; since v0.11.2
adler --doctor --suggest-known-present --apply --sites overrides.json --yes  # patch known_present in place; since v0.11.6
adler --doctor --suggest-extract --apply --sites overrides.json --yes  # patch extract blocks in place; since v0.11.6
adler --doctor --suggest-protection         # cross-scan telemetry; since v0.11.2
adler --doctor --format ndjson              # structured output (json|ndjson); since v0.12.0
```

`--doctor --fix` diffs the present/absent responses and prints a paste-
ready signal you can drop into the registry (or a local override). A
nightly GitHub Action runs the doctor across the whole registry and flags
structural rot.

`--format json` / `--format ndjson` <span class="since-chip">since v0.12.0</span> emits
structured output instead of the human-readable `[OK]` / `[FAIL]` lines.
`json` produces a single envelope `{"sites":[…],"summary":{…}}` (pretty-
printed); `ndjson` streams one record per line plus a final tagged
`{"type":"summary",…}` line, ideal for piping through `jq` or feeding
into `scripts/doctor_aggregate.py` (which auto-detects either format).
Each per-site record is `{"name":<str>,"verdict":"healthy"|"unhealthy",
"issues":[<str>]}`. The `--format csv` and `--format html` modes from
the scan path don't fit the doctor's shape and are rejected with an
actionable error.

`--apply` <span class="since-chip">since v0.11.2</span> closes the
doctor → suggestion → patch loop in three flavours:

- **With `--fix`** — walks the JSON via `--sites`, replaces the
  matching entry's `signals` array with the diffed suggestion, and
  writes back through a sibling `*.tmp` so a crash mid-write leaves
  the original intact.
- **With `--suggest-known-present`** <span class="since-chip">since v0.11.6</span> —
  discovers a fresh `known_present` candidate for each failing site
  (probes a small pool of well-known usernames) and writes the
  discovered value into the entry's `known_present` field. Same
  atomic-rename pattern.
- **With `--suggest-extract`** <span class="since-chip">since v0.11.6</span> —
  walks every *healthy* site that doesn't yet declare any `extract`
  rules, fetches the `known_present` profile page, and mines
  `OpenGraph` (`og:title` / `og:description` / `og:image`) and
  Twitter Card meta tags to derive a candidate `extract` block. The
  derived rules read each tag's `content` attribute, so they survive
  unrelated CSS churn as long as the meta block itself stays put.
  Sites with an existing `extract` array are skipped so hand-authored
  selectors aren't clobbered.

Every flavour prints a per-site `- old + new` diff and prompts once
for confirmation; `--yes` skips the prompt for CI batch repair.
Sites with no suggestion are skipped, names absent from the JSON file
are reported and skipped (never erased), and `--apply` requires
`--sites <writable>` because the embedded registry isn't patchable in
place. A bare `--apply --sites …` without any of `--fix`,
`--suggest-known-present`, or `--suggest-extract` errors out —
`--apply` is the verb, the other flag is the noun.

`--suggest-protection` <span class="since-chip">since v0.11.2</span>
reads the persisted scan history (default
`$XDG_CACHE_HOME/adler/scans/`, override with `--scans-dir`) and
surfaces sites that consistently escalated through the browser
backend. These are candidates for adding `protection: cloudflare`
to `sites.json` so future scans skip the failing HTTP probe and pick
the right transport up front. Pure suggestion path — never auto-
modifies, same convention as `--suggest-known-present`. Output is a
paste-ready table plus a `PROTECTION additions:` block.

## MCP server <span class="since-chip">since v0.12.0</span>

Start with `catalog_coverage` to preview the embedded base catalog through
the [Model Context Protocol](https://modelcontextprotocol.io/). This works
without a username, model, provider key or request to an external site.

**Try both transports.** From the Adler source checkout with a debug
binary and Python 3.11 or later, run the local example.

```bash
python3 -B examples/integration/mcp.py target/debug/adler
```

The example starts its own servers, checks discovery and previews, and
reads an incomplete fictional report from isolated history. To try just
one transport, append `--transport stdio` or `--transport http`.

**Configure your client.** Use stdio when the client starts Adler. Replace
the example directory with a fresh, private, absolute path. Use an
absolute executable path too if your client cannot find `adler` on PATH.

```json
{
  "mcpServers": {
    "adler": {
      "command": "adler",
      "args": ["--mcp", "--scans-dir", "/path/to/empty-history"]
    }
  }
}
```

For Streamable HTTP, start Adler separately. Set the client URL to
`http://127.0.0.1:8766/mcp`. Stop the server with Ctrl+C when done.

```bash
history_dir=$(mktemp -d)
adler --mcp-http 127.0.0.1:8766 --scans-dir "$history_dir"
rmdir "$history_dir"
```

**Discover and call the tool.** Both transports use the same sequence.
Send `initialize`, wait for the response, send `notifications/initialized`,
then request `tools/list`. Find `catalog_coverage` by name and inspect
its `inputSchema` and `outputSchema`. Call it with empty arguments.

```json
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"catalog_coverage","arguments":{}}}
```

Look for a top-level JSON-RPC `error` before reading `result`. A bad
tool name returns `error.code = -32602`. A rejected preview filter sets
`result.isError` to true with `result.structuredContent.error` equal to
`invalid_filter`. Check the discovered output schema and read
`result.structuredContent`. Clients that only handle text can parse
`result.content[0].text` as JSON.

The base preview has `schema_version` 2, `listed` 1,821,
`policy_blocked` 636 and `eligible_ceiling` 1,185. The ceiling is an
upper bound before input checks. Compare it with
`adler --no-wmn --coverage --format json`.

**Upgrading from v0.23.0.** That version omitted the coverage output
schema and could ignore unknown filters. Send `{"top":50}` directly as
`arguments`. The inclusive rank cutoff leaves 32 entries. Starting
with v0.24.0, `{"toop":50}`, `{"filter":{"top":50}}` and `{"top":"50"}`
all fail. Keep the MCP spelling `include_nsfw` for this tool.

**Tools**

- `catalog_coverage` — preview catalog counts after filtering.
- `list_sites` — browse the enabled registry; filter by `tag` /
  `exclude_tag` / `include_nsfw`.
- `scan_username` — single-username scan; streams per-site progress
  as MCP `notifications/progress` when the client supplies a
  `progressToken`.
- `scan_batch` — sequential multi-username scan; same shared
  `ScanFilter` shape as `scan_username`.
- `doctor_check` — health probe one named site; useful for triaging
  "why didn't this site come back Found?".
- `get_scan_history` — recent saved scans from the configured
  [history directory](/web-ui/#history).
- `diff_scans` — compare two persisted scan ids; returns added /
  removed Found accounts, verdict changes, and profile-evidence changes.
- `get_investigation_report` — return a case-level report as direct JSON
  `InvestigationReport` or rendered Markdown.

**Resources** (browsable data):

- `adler://registry/sites` — every enabled site (compact: name, URL
  template, tags, popularity).
- `adler://registry/tags` — every tag with its enabled-site count.
- `adler://registry/disabled` — disabled entries with their
  `disabled_reason` annotations (audit surface).
- `adler://scans/recent` — recent persisted scan summaries.
- `adler://watchlists/default` — local watchlist summary.
- `adler://scans/{id}` — full envelope for one scan (template).
- `adler://scans/{from}/diff/{to}` — persisted scan diff (template).
- `adler://timelines/{username}` — added / removed / reappeared /
  evidence-changed timeline for a username.
- `adler://reports/{id}` — JSON `InvestigationReport` for a persisted
  scan.

`scan_username`, `scan_batch`, persisted scan resources, and reports
surface `evidence`, `profile_evidence`, `confidence`, transport
metadata, and `identity_clusters`. Agent prompts instruct consumers to
use clusters first, cite confidence reasons, and explicitly mark
`uncertain: true` clusters as tentative.

**Prompts** (templated OSINT workflows the agent can `prompts/get`):

- `investigate_username(username, regions?, categories?)` — full
  OSINT walk for one identity.
- `audit_registry_health(focus?)` — doctor + dedup + disabled audit
  with a built-in ~5-site doctor budget.
- `correlate_accounts(usernames)` — scan a list and look for shared
  profile signal (Strong / Plausible / Weak / Distinct rubric).

**Local access.** Keep the HTTP listener on loopback. It has no
authentication. Stdio only requires a local subprocess. Use
`--scans-dir` to isolate saved reports on either transport. MCP does
not accept `--ephemeral`.

**Ethical line.** The MCP `instructions` block sent to the agent on
`initialize` restates the project's bound: authorised security
testing / OSINT research / defensive work only; no harassment /
doxxing / unauthorised surveillance. The `investigate_username`
prompt repeats this in its body for context.

## When things go wrong

Real shapes for the most common failure modes — copy-and-paste examples
of what each error looks like so you can match a pattern in your own
output without guessing.

### Unknown egress name from `POST /api/scan` <span class="since-chip">since v0.11</span>

When the SPA's Advanced filters → Egress section sends an `egress_names`
entry that's not in the loaded pool, the API rejects at the boundary
rather than silently dropping to "no egress matched":

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": "unknown_egress",
  "message": "egress not in pool: us-residential-typo"
}
```

CLI equivalent: the `--proxy-pool` TOML is read at startup, so a typo
in the file surfaces as a config error before any scan runs.

### Site policy needs an egress the pool can't supply

The site declares `access.geo = ["pl"]` (a Polish IP), the pool has
nothing tagged `pl`. The probe never goes out; the verdict carries the
reason:

```json
{
  "site": "VK",
  "kind": "uncertain",
  "reason": "geo_unavailable",
  "transport": "http",
  "escalations": 0,
  "elapsed_ms": 0
}
```

Remedy: add a Polish egress to `pool.toml`, or accept the Uncertain (a
location you can't reach is not evidence the account is absent).

### Named session missing

The site declares `access.session = "ig"` and you didn't pass
`--sessions <file>` (or the file doesn't have an `[ig]` block). Same
pattern, different reason:

```json
{
  "site": "Instagram",
  "kind": "uncertain",
  "reason": "session_required",
  "transport": "http",
  "escalations": 0,
  "elapsed_ms": 0
}
```

Remedy: copy the Instagram cookies from your browser's devtools into
`[ig]` block of `sessions.toml`.

### Deadline exceeded mid-scan

You set `--deadline-secs 30` on a 2,000-site scan and ran out of time.
Sites that didn't get their turn surface with:

```json
{
  "site": "Wattpad",
  "kind": "uncertain",
  "reason": "deadline",
  "elapsed_ms": 0
}
```

Remedy: narrow with `--tag` / `--only`, raise `--deadline-secs`, or
raise `--concurrency`.

### Browser budget exhausted

`--browser-budget 5` set, more than five `bot-protected` sites in the
scope:

```json
{
  "site": "Threads",
  "kind": "uncertain",
  "reason": "browser_budget",
  "elapsed_ms": 0
}
```

The first five `bot-protected` sites went through the browser
successfully; the rest fall back to this honest Uncertain rather than
silently dropping out of the scan. Remedy: raise `--browser-budget` or
`--exclude-tag bot-protected` to skip the subset entirely.
