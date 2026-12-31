# adler-docs

[![Cloudflare Pages](https://img.shields.io/badge/cloudflare%20pages-adler--docs.pages.dev-orange?logo=cloudflarepages&logoColor=white)](https://adler-docs.pages.dev/)
[![Links](https://github.com/commit3296/adler-docs/actions/workflows/links.yml/badge.svg)](https://github.com/commit3296/adler-docs/actions/workflows/links.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

User-facing documentation for [Adler](https://github.com/commit3296/adler),
an OSINT username-search tool. Built with [Astro
Starlight](https://starlight.astro.build/) and deployed to **Cloudflare
Pages** at <https://adler-docs.pages.dev/>.

The `adler` Rust API reference lives on
[docs.rs](https://docs.rs/adler-core); this site covers the user-facing
manual (installation, the access engine, the web UI, embedding,
investigation reports, troubleshooting).

## Preview the integration guide

Run `npm ci` once, then `npm run check:integration -- --serve`.
Open `/integrate/` on the loopback URL printed by Astro. Follow
**Quality preview** for the draft report. The check uses a temporary
copy. The regular build retains the published v0.23.0 report.

The three draft files in `scripts/preview-024/` are generated copies.
Edit the guide in the Adler repository and regenerate the report there.
Run `node scripts/preview-024/sync.mjs ../repo --write` here, adjusting
the checkout path if needed. Omit `--write` to check both copies.

## Repository layout

```
.
├── public/                       # static assets served verbatim
├── src/
│   ├── components/
│   │   ├── Head.astro            # social cards and software metadata
│   │   └── ThemeSelect.astro     # empty override → hides theme switcher
│   ├── content/docs/             # the actual pages, slugs map to URLs
│   │   ├── index.mdx
│   │   ├── compare.md
│   │   ├── alternatives/
│   │   ├── install.md
│   │   ├── quickstart.md
│   │   ├── first-scan.md
│   │   ├── usage.md
│   │   ├── access-engine.md
│   │   ├── web-ui.md
│   │   ├── investigation-reports.md
│   │   ├── embedding.md
│   │   ├── site-registry.md
│   │   └── faq.md
│   ├── styles/
│   │   └── adler.css             # Starlight var overrides → SPA theme
│   └── content.config.ts
├── astro.config.mjs              # sidebar + site config
├── .nvmrc                        # Node 24 for Astro 7
└── package.json
```

## Local development

```bash
npm ci
npm run dev      # http://localhost:4321/
npm run build    # produces dist/
npm run preview  # serve dist/ for a final sanity-check before push
```

## Content priorities

Keep the first-user path current with the shipped Adler binary:

1. Install the binary and verify it.
2. Run a small explained scan.
3. Read verdicts, confidence, signal evidence, and profile evidence.
4. Use enrichment / Web UI when identity clusters or report exports
   matter.
5. Export finished scans as Markdown, JSON, or HTML investigation
   reports for handoff.

When the Web UI changes, update `public/screenshots/` and
`SCREENSHOTS.md` in the same PR as the affected guide text.

## Deploy

Cloudflare Pages owns build + deploy. Settings:

| Setting               | Value                |
| --------------------- | -------------------- |
| Production branch     | `main`               |
| Framework preset      | Astro                |
| Build command         | `npm run build`      |
| Build output directory| `dist`               |
| Node version          | `24` (`.nvmrc`)      |

Every push to `main` triggers a production build; every PR gets a
preview deployment with its own URL — so doc changes can be reviewed
visually before merge.

## Discovery checks after deployment

1. Check the live `/robots.txt`, `/llms.txt` and `/sitemap-index.xml`. Compare
   the live directives with the build, since Cloudflare can add rules.
2. Verify ownership of `https://adler-docs.pages.dev/` in Google Search Console
   and Bing Webmaster Tools. Submit the sitemap index and inspect the homepage,
   `/compare/`, `/alternatives/sherlock/` and `/alternatives/maigret/`.
   Record index status and inspection date separately from HTTP availability.
3. Check aggregate referral domains for ChatGPT, Gemini, Claude and Perplexity
   in available analytics. Keep docs traffic separate from GitHub referrals.
   Missing referral data is inconclusive. Avoid collecting query text.
4. Recheck versioned primary sources when updating comparison pages. Repeat
   the [recommendation survey](https://github.com/commit3296/adler/tree/main/bench/recommendations)
   after indexing and compare identical questions and modes.

## Contributing

Spotted a typo or want to expand a guide? PRs welcome. Each Starlight
page has an "Edit this page" link in the footer that takes you to the
right file on GitHub.

For larger structural changes (new sections, sidebar reshuffles), open
an issue on the main [`adler`](https://github.com/commit3296/adler)
repo first so we can align on scope.

## License

MIT, same as the main Adler project.

### Verify the quality report

The quality page uses the reviewed v0.23.0 tables and links to
`public/quality/v0.23.0.json`. Its revision identifies the tagged Adler
commit. Keep the original evidence and source hashes unchanged. Never copy the input cases or private reports. Keep prior
downloads intact.

```sh
npm run build
npm run check:quality
```

The check pins the download hashes, reads the generated HTML, verifies
every metric and historical table cell and resolves the page's local
links. The build refuses incompatible historical fixtures and invalid
section receipts. For a new report, review the source evidence before
updating the hash and revision in `scripts/quality-release-023.json` for schema 3. The original
`scripts/quality-release.json` still pins the v0.22.0 archive.

### Verify the v0.22.0 preview

The [preview page](src/content/docs/quality-preview.mdx) reads only
`public/quality/v0.22.0-preview.json`. Copy the reviewed aggregate from
the Adler repository byte for byte. Pin its SHA-256, evidence revision,
review date, generator and suites in `scripts/quality-preview.json`.
Keep this evidence separate from the tagged release report.

Run the same build and quality check above. The checker verifies the
release and preview receipts, all archived download hashes, the rendered
labels, values, units, revisions and limitations, and local links on both
report pages and the [migration guide](src/content/docs/upgrade-022.md).
The guide includes a rollback procedure for users of the preview.

### Check the v0.23.0 draft offline

After installing the dependencies, run `npm run check:quality:preview`.
The command builds a temporary copy of the site with the candidate page,
checks its table cells, four CLI examples, links and download, then removes
the copy. It also verifies the stable report and archived downloads. The
ordinary build serves v0.23.0 and keeps the v0.22.0 archive. Missing or changed draft files
fail the preview check without replacing the stable report.

Keep the reviewed copies of `docs/v0.23.0-stage11.md` and
`docs/evidence/v0.23.0/v0.23.0-preview.json` from Adler in
`scripts/preview-023/`. Compare the bytes with the source checkout and
review both SHA-256 digests in `pins.json`. Keep these files outside
`public/` and `src/` until stable publication is approved.
