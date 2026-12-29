---
title: Site registry
description: Adler registry sources, enabled entries, detection signals, data licensing and signature validation.
---

<p class="audience-badge audience-contributor">For contributors · registry</p>
<p class="audience-badge audience-operator">For operators · context</p>
<span class="type-chip type-reference">Reference</span>

## Lineage

The default registry (`adler-core/data/sites.json`, 1,900 entries in v0.23.0) is
generated from MIT-licensed upstream data — the [Sherlock
project](https://github.com/sherlock-project/sherlock) (base) plus the
[Maigret project](https://github.com/soxoj/maigret) (engine-inherited
forum platforms and additional sites) — via `scripts/import_sherlock.py`
and `scripts/import_maigret.py`.

A supplementary registry derived from
[WhatsMyName](https://github.com/WebBreacher/WhatsMyName) ships in
`adler-core/data/sites_wmn.json` and is **included by default**.
It contains 675 entries in v0.23.0. The file is licensed CC BY-SA 4.0. If you
redistribute Adler scan output and need an MIT-only data lineage, pass
`--no-wmn` to drop the tranche.

## How many entries are listed by default?

In v0.23.0, `adler --list-sites` lists **2,205 entries** with default settings.
Policy checks block 645 of these entries before dispatch. At most 1,560 remain eligible before input checks. See the [quality report](/quality/) for the breakdown.

The two files overlap, so adding their lengths overstates coverage.

| Stage | Change | Remaining entries |
| --- | ---: | ---: |
| Both files before merging | 1,900 + 675 | 2,575 |
| Skip supplementary entries with a matching name | −213 | 2,362 |
| Skip remaining enabled entries whose URL an enabled base entry already uses | −51 | 2,311 |
| Exclude disabled entries from listings | −65 | 2,246 |
| Apply the default filter for the `nsfw` tag | −41 | 2,205 |

The loader compares names without regard to case and compares URL templates
exactly. Counts describe entries, which can share a domain. They do not
measure availability or accuracy. See the [quality report](/quality/) for
metadata gaps and synthetic results across releases.

For v0.19.0, see [changes to default visibility and custom registry validation](/upgrade-019/#custom-registries).

## Detection signals

Each site is probed with *multi-signal detection*: the HTTP status, body
markers, strict username markers, and redirect behaviour are combined
into one verdict — `Found`, `NotFound`, or `Uncertain(reason)` — rather
than relying on a single status check. This lowers false positives on
sites that return `200` for every username.

The signal pipeline is **negative-priority**: any `NotFound` vote wins
over `Found`; no votes → `Uncertain`. A per-site `regex_check` mismatch
short-circuits with `Uncertain(UsernameNotAllowed)` before any HTTP
request, so the engine doesn't spend a network round-trip on
syntactically illegal usernames.

<pre class="mermaid">
flowchart LR
    Resp[HTTP / browser response] --> S1[Signal 1<br/>StatusFound 200]
    Resp --> S2[Signal 2<br/>BodyContains username]
    Resp --> S3[Signal 3<br/>StatusNotFound 404]
    Resp --> SN[Signal N<br/>...]
    S1 --> V1{Vote}
    S2 --> V2{Vote}
    S3 --> V3{Vote}
    SN --> VN{Vote}
    V1 --> Agg[Aggregate<br/>negative-priority]
    V2 --> Agg
    V3 --> Agg
    VN --> Agg
    Agg -->|Any NotFound vote| NF[Verdict: NotFound]
    Agg -->|Only Found votes| F[Verdict: Found]
    Agg -->|No matching votes| U[Verdict: Uncertain]
</pre>

The negative-priority bias is what lets Adler keep precision high on
sites that return `200` for every username path: as soon as one signal
fires `NotFound`, the rest don't get the chance to upgrade it. The
trade-off is the third bucket — when no rule fires either way, we land
in `Uncertain` instead of inventing a vote.

`body_username` is the strict username-confirmation signal. Its marker
must contain `{username}`; Adler renders it with the same canonical
username used in `url_for()` and only attaches username profile evidence
when the response body contains that rendered marker. A generic
`body_present: "username"` or a URL template match is not accepted as
username proof.

The full schema lives at
[`docs/sites.schema.json`](https://github.com/commit3296/adler/blob/main/docs/sites.schema.json)
in the repository.

## Detection rate

In v0.23.0, 2,246 entries remain enabled after merging the registries.
The default filter lists 2,205 of them. These counts describe
the registry configuration. They cannot tell you how many sites will return
a conclusive result or how often the result will be correct.

The [registry health checks](https://github.com/commit3296/adler/blob/v0.19.0/docs/registry-health-baselines.md)
use sample accounts. To interpret a test, check the date, sample size and
number of uncertain outcomes before drawing conclusions about coverage.

## Validating signatures

Detections are imported **unverified** — upstream signatures rot over
time. Validate them with the built-in health check:

```bash
adler --doctor                 # check every site's signature
adler --doctor --only github   # check a subset
```

`--doctor` probes each site's known-present user (must be Found) and a
random nonsense user (must not be Found), reporting any site whose
detection no longer holds. `--doctor --fix` additionally suggests a
corrected signature for failing sites by diffing the present/absent
responses. A nightly GitHub Actions workflow
(`.github/workflows/doctor.yml`) runs the check across the whole
registry and flags structural rot.

<pre class="mermaid">
flowchart TD
    Start([adler --doctor]) --> ForEach[For each site<br/>in scope]
    ForEach --> KP[Probe known_present user]
    ForEach --> KN[Probe random nonsense user<br/>e.g. xkqmwt-2026]
    KP --> KPV{Verdict?}
    KN --> KNV{Verdict?}
    KPV -->|Found| KPok[OK ✓]
    KPV -->|NotFound or Uncertain| KPbad[Signal mismatch:<br/>known account not detected]
    KNV -->|NotFound| KNok[OK ✓]
    KNV -->|Found| KNbad[Signal too broad:<br/>nonsense detected as Found]
    KPok --> Both{Both halves OK?}
    KNok --> Both
    Both -->|Yes| Healthy[Healthy]
    KPbad --> Diff{--fix mode?}
    KNbad --> Diff
    Diff -->|No| Unhealthy[Report unhealthy]
    Diff -->|Yes| Suggest[Diff present vs absent responses,<br/>print corrected signal]
</pre>

## When the doctor flags something

Three shapes you'll actually see in `--doctor` output.

### Stale `known_present` user

The site's known-present user account was deleted upstream. The doctor
probes it, the site says `NotFound`, and the half fails:

```text
✗ Unhealthy: about.me
    known_present "blue" → NotFound
    (rule: status_found [200])
    nonsense "xkqmwt-2026" → NotFound  (OK)
    → suggestion: run `--doctor --suggest-known-present --only about.me`
      to discover a live candidate
```

Remedy: run `--doctor --suggest-known-present` to probe the candidate
pool (the site's brand name plus `torvalds` / `octocat` / `admin` / …);
paste the printed `OVERRIDES` block into your local config.

### Signal too broad (false positive)

A site whose detection rule fires `Found` for *every* username — the
nonsense user gets a `Found` verdict it shouldn't:

```text
✗ Unhealthy: forum.example.com
    known_present "torvalds" → Found  (OK)
    nonsense "xkqmwt-2026" → Found
    (rule: status_found [200])
    → signal too broad: the same status fires for both halves;
      run with --fix to diff the present and absent responses
```

Remedy: `adler --doctor --fix --only forum.example.com` diffs the two
responses and proposes a tighter signal (e.g. a body marker that's
present for real users but absent on the 404 path the site disguises
as 200).

### Bot-protected from datacenter IP

Both halves come back `Uncertain` because neither user gets a working
response from a banned IP:

```text
~ Inconclusive: instagram.com
    known_present "instagram" → Uncertain(cloudflare_challenge)
    nonsense "xkqmwt-2026" → Uncertain(cloudflare_challenge)
    → tagged `bot-protected`; doctor needs --browser-backend to verify.
      Re-run with `--doctor --browser-backend local --only instagram`.
```

Remedy: as the message says. Doctor's `--browser-backend` flag routes
the bot-protected subset through real Chrome so the diff sees real
profile pages rather than two identical Cloudflare interstitials.

## Performance

A scan is network-bound: the engine itself is negligible. The
`executor::run` benchmark (`cargo bench -p adler-core`) fans out 50
probes against a local mock server in **~1.6 ms total — roughly 32 µs
per site** of framework overhead (~30K sites / s), while a real HTTP
request takes 100–1000 ms. So wall-clock time is set almost entirely by
how many requests are in flight.

The lever that matters is therefore concurrency, not micro-optimisation:

- `--concurrency` (default **32**) bounds in-flight probes. Most sites
  are distinct hosts, so the per-host throttle rarely serialises;
  raising it (e.g. `--concurrency 64`) shortens large scans, with
  diminishing returns past your network's limits.
- The result cache (`~/.cache/adler/`) skips re-probing unchanged sites
  between runs entirely.
- `--max-rps` trades throughput for politeness when you need a global
  cap.
