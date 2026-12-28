---
title: Install
description: cargo binstall, cargo install, build from source.
---

<p class="audience-badge audience-operator">For operators · running scans</p>
<span class="type-chip type-howto">How-to</span>

## Install v0.19.0

Download the archive for your platform from the
[GitHub release](https://github.com/commit3296/adler/releases/tag/v0.19.0)
or [build from the tagged source](#from-the-repository).
To install or update to this exact version from crates.io, run
`cargo install --locked adler-cli --version 0.19.0`. Check the result with
`adler --version`.

Read [Upgrading to v0.19.0](/upgrade-019/) before sharing a history directory or cache.

Testing a candidate build? See the [v0.20 release notes and migration preview](/upgrade-020/).

## From `cargo binstall` (recommended)

Pre-built binary from the GitHub release — instant, no compile:

```bash
cargo binstall adler-cli            # https://github.com/cargo-bins/cargo-binstall
```

`cargo binstall` ships impersonate-enabled binaries on x86_64-linux,
both macOS targets, and Windows. The `aarch64-unknown-linux-gnu` build
ships *without* the impersonate feature — see [TLS-fingerprint
impersonation](/access-engine/#tls-fingerprint-impersonation)
for why and how to opt back in.

## From source (`cargo install`)

Compiles locally; ~1–2 min on a recent machine:

```bash
cargo install --locked adler-cli
```

To include TLS-fingerprint impersonation (needed for sites tagged
`protection: tls-fingerprint`):

```bash
cargo install adler-cli --features impersonate
```

The feature pulls in BoringSSL and needs `cmake`, a C++ compiler, and
`libclang` at build time:

- Fedora: `sudo dnf install cmake gcc-c++ clang`
- Debian / Ubuntu: `sudo apt install cmake clang libclang-dev`
- macOS: `brew install cmake` (clang ships with the developer tools)
- Windows: install the LLVM toolchain; the build script reads `LIBCLANG_PATH`

## From the repository

```bash
git clone --branch v0.19.0 https://github.com/commit3296/adler.git
cd adler
# Use Node.js 24 to build the embedded Web UI.
(cd adler-server/web && npm ci && npm run build)
cargo install --locked --path adler-cli
```

## Requirements

- **Rust ≥ 1.88** for compiling from source.
- For `--browser-backend local`: Chrome or Chromium reachable on `PATH`.
- For `--browser-backend browserbase`: `ADLER_BROWSERBASE_API_KEY` and
  `ADLER_BROWSERBASE_PROJECT_ID` environment variables; see
  [Access engine → Browser backend](/access-engine/#browser-backend).

## What ships

The installed binary is `adler`. The library
([`adler-core`](https://crates.io/crates/adler-core)) is published
separately for embedding the engine in your own tools — see
[Embedding](/embedding/).

| Crate         | Kind | Purpose                                                  |
| ------------- | ---- | -------------------------------------------------------- |
| `adler-core`  | lib  | Detection engine, site registry, evidence/confidence models, identity clusters, investigation report model. |
| `adler-server`| lib  | HTTP API + SSE streaming + scan persistence; exposes persisted scans, reports, timelines, and the embedded SolidJS web UI. |
| `adler-cli`   | bin  | `adler` command-line interface; scans, explains evidence, renders report exports, and launches the embedded server + UI with `--web`. |

## Verifying the install

```bash
adler --version
adler --doctor --only github   # quick check against a known signature
```

`adler --version` <span class="since-chip">since v0.11.4</span> prints
the crate version plus build provenance (short git SHA, target triple,
opt-in feature flags). Include the multi-line output verbatim in bug
reports so the maintainer doesn't have to ask which build you have:

```text
adler 0.19.0
commit:   87049b581c63
target:   x86_64-unknown-linux-gnu
features: impersonate
```

`-V` keeps the one-line form for scripts.

## First useful run

After the binary is verified, run a small explained scan before scaling
to the full registry:

```bash
adler --explain --only github,gitlab torvalds
```

That path confirms the registry, network, text renderer, confidence
rules, and signal evidence are all working. For the full onboarding
flow — scan, evidence, confidence, identity clusters, and report export
— continue to [Quickstart](/quickstart/) or the guided
[First scan walkthrough](/first-scan/).

For a browser workflow with persisted scan ids and one-click case-file
exports:

```bash
adler --web
# http://127.0.0.1:8080
```

## Verifying release archives (Sigstore cosign)

Every platform archive attached to a GitHub Release
<span class="since-chip">since v0.11.4</span> ships with a matching
`.sig` (Sigstore signature) and `.pem` (Fulcio certificate). Signing
is keyless — no long-lived key in repo secrets — backed by the
workflow's OIDC token, exchanged for a short-lived certificate bound
to `release.yml@<release-tag>`. Verification recipe:

```bash
TAG=v0.19.0                                  # or whichever release
ARCHIVE=adler-x86_64-unknown-linux-gnu.tar.gz

# Pull the archive + signature + certificate from the release.
gh release download "$TAG" --repo commit3296/adler \
  --pattern "$ARCHIVE" --pattern "$ARCHIVE.sig" --pattern "$ARCHIVE.pem"

# Verify the signature is bound to this repo's release.yml workflow.
cosign verify-blob \
  --certificate "$ARCHIVE.pem" \
  --signature   "$ARCHIVE.sig" \
  --certificate-identity "https://github.com/commit3296/adler/.github/workflows/release.yml@refs/tags/$TAG" \
  --certificate-oidc-issuer 'https://token.actions.githubusercontent.com' \
  "$ARCHIVE"
```

A successful verification prints `Verified OK`. The certificate identity
must match the Adler release workflow and the exact tag selected above.
Use a separate download directory for each tag to keep archives and their
signatures together.

## For distro packagers

`adler --man-page` <span class="since-chip">since v0.11.4</span> prints
a roff(1) man page generated from the same clap definition that
drives `--help`, so there's no hand-maintained `.1` file to fall out
of sync. Pipe it straight into the package's man path:

```bash
adler --man-page > /usr/share/man/man1/adler.1
```

The page comes out as one OPTIONS block; help-group subsections
documented in `--help` are a clap-mangen upstream limitation.
