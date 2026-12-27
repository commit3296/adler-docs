---
title: Honest verdicts
description: Understand Found, NotFound and Uncertain in Adler results, review the evidence and interpret incomplete checks.
---

## The principle

A result describes what Adler could determine from a site's response at
the time of the check. Even a strong match on a username cannot tell you
whether the same person controls accounts on two sites.

## The three verdicts

| Verdict | Interpretation |
| --- | --- |
| `Found` | The response matched the site's rules for an existing profile. Verify the match before attributing it to anyone. |
| `NotFound` | The response matched the site's rules for a missing profile. A stale rule can still produce an error. |
| `Uncertain` | Adler lacked enough evidence to decide. The accompanying reason explains why. |

## Why "Uncertain" matters

Suppose you review ten of your own profiles. Six return a match, two
return a missing-profile page and two requests time out. Report six
matches, two apparent absences and two unresolved checks. Counting four
absences would hide the timeouts.

## The Uncertain reason taxonomy

A rate limit (`rate_limited`) means the service restricted requests.
A CAPTCHA (`captcha`) means the response presented a challenge.
Neither response establishes whether a profile exists. Keep the reason
with the result when exporting or summarizing a report.

## Where this principle lives in the code

See `MatchKind` and `UncertainReason` in the
[adler-core API](https://docs.rs/adler-core/0.17.0/adler_core/).
For more context, read about [registry rules](/site-registry/),
[evidence in saved reports](/investigation-reports/) and
[comparing results across tools](/faq/#why-does-adler-report-fewer-found-accounts-than-sherlock-or-maigret).
