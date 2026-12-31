// Inspect the built HTML independently of Astro. Do not run any page scripts.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parse } from "parse5";
import current from "./quality-release-023.json" with { type: "json" };
import pins from "./preview-023/pins.json" with { type: "json" };
import stable from "./quality-release.json" with { type: "json" };
import pin from "./quality-preview.json" with { type: "json" };

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
const text = node => node.value ?? (node.childNodes ?? []).map(text).join("").trim();
function find(node, matches) {
    return [...(matches(node) ? [node] : []), ...(node.childNodes ?? []).flatMap(n => find(n, matches))];
}
const by = (node, name) => find(node, n => attr(n, name) !== undefined);
const tags = (node, name) => find(node, n => n.tagName === name);
function field(node, name) {
    const matches = by(node, name);
    assert.equal(matches.length, 1, name);
    return text(matches[0]);
}
function download(file, hash) {
    const bytes = readFileSync(join("dist/quality", file));
    assert.ok(bytes.equals(readFileSync(join("public/quality", file))), file);
    assert.equal(sha(bytes), hash, file);
    return JSON.parse(bytes);
}
const report = download("v0.22.0.json", stable.sha256);
assert.equal(report.revision, stable.revision);
assert.equal(report.tag, "v0.22.0");
assert.equal(report.status, "release");
assert.equal(report.schema_version, 2);
download("v0.21.0.json", "cb6f17012551d76268644f6ab0589bf7e28d8053ca7b5d18ffaedc953e10db0d");
const preview = download("v0.22.0-preview.json", pin.sha256);
assert.equal(preview.schema_version, 2);
assert.deepEqual(report.sections, preview.sections);
assert.equal(preview.status, "preview");
assert.equal(preview.tag, "v0.22.0");
assert.equal(preview.revision, pin.revision);
assert.equal(preview.reviewed_at, pin.reviewed_at);
assert.equal(preview.generator, pin.generator);
assert.deepEqual(Object.keys(preview.sections), Object.keys(pin.suites));
download("v0.16.0.json", "1cbb0558649f71bf7308ac78e308dc1817be01b50a223ef047fcab65278c2b8d");
download("v0.17.0.json", "52b95b6f485337def3a66d905389ddc1648e89cef1d800e6e22c939f1307ed70");
download("v0.18.0.json", "dd7a0a446d2e248fd418ad37b073810eac9dd9823e10d1437908381753afa57d");
download("v0.21.0-preview.json", "7d0d73f11b4f1b95f2c67f2e15ce40e24e25c932db9c286b9832cca98f125892");
const archive = [
    download("v0.18.0-cases.json", "6ab7e61c4183fb71cac0821b36a4d1859866947e8caa77d2f213d6fc3ec77404"),
    download("v0.19.0.json", "3739aaaa71b36630e31eb58a0dfa34b1b3270550f6a82278b09b1e82c692fd1a"),
    download("v0.20.0.json", "f908b4da3ec30513cecf9a4ab1c58252a0e8a771ec4fc437a20ec841d9da1af8"),
];
function checkReceipt({ receipt, ...body }) {
    assert.equal(sha(JSON.stringify(body)), receipt);
}

function checkReport(page, report, filename) {
    const [link] = by(page, "data-download");
    assert.equal(field(page, "data-download"), `Download the ${report.tag} ${report.status} JSON`);
    assert.equal(attr(link, "href"), "/quality/" + filename);
    assert.ok(attr(link, "download") !== undefined);
    if (report.schema_version === 2) {
        checkReceipt(report);
        assert.equal(field(page, "data-report-receipt"), report.receipt);
        assert.equal(field(page, "data-reviewed"), report.reviewed_at);
        assert.equal(field(page, "data-generator"), report.generator);
    }
    assert.equal(field(page, "data-revision"), report.revision);
    const sections = by(page, "data-section");
    assert.deepEqual(sections.map(n => attr(n, "data-section")), Object.keys(report.sections));
    let count = 0;
    for (const section of sections) {
        const key = attr(section, "data-section");
        const data = report.sections[key];
        assert.equal(text(tags(section, "h3")[0]), data.title);
        checkReceipt(data);
        assert.equal(field(section, "data-tag"), data.tag);
        assert.equal(field(section, "data-status"), report.status);
        if (report.schema_version === 2) {
            assert.equal(data.suite, pin.suites[key]);
            assert.equal(field(section, "data-suite"), data.suite);
        }
        assert.equal(field(section, "data-denominator"), String(data.denominator));
        assert.equal(field(tags(section, "p")[0], "data-unit"), data.unit);
        assert.equal(field(section, "data-receipt"), data.receipt);
        if (data.fixture_sha256) assert.equal(field(section, "data-fixture"), data.fixture_sha256);
        assert.deepEqual(tags(section, "li").map(text), data.notes);
        const rows = by(section, "data-metric");
        assert.deepEqual(rows.map(n => attr(n, "data-metric")), Object.keys(data.metrics));
        for (const row of rows) {
            const metric = data.metrics[attr(row, "data-metric")];
            assert.equal(text(tags(row, "th")[0]), metric.label);
            assert.equal(field(row, "data-number"), String(metric.value ?? "Unknown"));
            assert.equal(field(row, "data-unit"), metric.unit);
            assert.equal(attr(row, "data-value"), String(metric.value));
            count++;
        }
    }
    return count;
}

const built = slug => parse(readFileSync(`dist/${slug}/index.html`, "utf8"));
const page = built("quality");
const released = download("v0.23.0.json", current.sha256);
const reviewed = readFileSync("scripts/preview-023/v0.23.0-preview.json");
assert.equal(sha(reviewed), pins.json);
assert.match(current.revision, /^[0-9a-f]{40}$/);
assert.deepEqual(released, { ...JSON.parse(reviewed), status: "release",
    revision: current.revision, revision_role: "release_commit" });
assert.equal(released.fallback.sha256, stable.sha256);
const evidence = readFileSync("scripts/preview-023/v0.23.0-stage11.md", "utf8");
assert.equal(sha(evidence), pins.markdown);
const rows023 = evidence.split("\n").filter(line => line.startsWith("|") && !/^[-|: ]+$/.test(line))
    .map(line => line.slice(1, -1).split("|").map(cell => cell.trim().replaceAll("`", "")));
assert.equal(rows023.length, 23);
assert.deepEqual(tags(page, "tr").slice(0, rows023.length).map(row =>
    tags(row, "th").concat(tags(row, "td")).map(text)), rows023);
assert.ok(tags(page, "a").some(n => attr(n, "href") ===
    "https://github.com/commit3296/adler/commit/" + current.revision));
assert.ok(text(built("install")).includes(current.revision.slice(0, 12)));
checkLinks(built("upgrade-023"), "upgrade-023", ["/quality/", "/install/", "/quality/v0.22.0.json"]);
const previewPage = built("quality-preview");
const count = checkReport(page, report, "v0.22.0.json");
const previewCount = checkReport(previewPage, preview, "v0.22.0-preview.json");

const tables = by(page, "data-historical");
assert.equal(tables.length, 2);
let historical = 0;
for (const table of tables) {
    const metadata = attr(table, "data-historical") === "metadata";
    const revisions = by(table, "data-commit");
    assert.deepEqual(revisions.map(n => attr(n, "title")), archive.map(r => r.release_commit));
    assert.deepEqual(revisions.map(text), archive.map(r => r.release_commit.slice(0, 8)));
    const rows = by(table, "data-key");
    assert.equal(rows.length, metadata ? 9 : 6);
    for (const row of rows) {
        const key = attr(row, "data-key");
        const expected = archive.map(r => (metadata ? r.metadata.totals : r.synthetic)[key].toLocaleString("en-US"));
        assert.deepEqual(tags(row, "td").map(text), expected, key);
        historical += expected.length;
    }
}

function checkLinks(page, slug, required) {
    const links = new Set(tags(page, "a").map(n => attr(n, "href")).filter(Boolean));
    for (const href of links) {
        const url = new URL(href, `https://adler-docs.pages.dev/${slug}/`);
        if (url.origin !== "https://adler-docs.pages.dev") continue;
        let path = join("dist", decodeURIComponent(url.pathname));
        if (statSync(path).isDirectory()) path = join(path, "index.html");
        assert.ok(statSync(path).isFile(), href);
        if (url.hash) {
            const target = parse(readFileSync(path, "utf8"));
            assert.equal(find(target, n => attr(n, "id") === decodeURIComponent(url.hash.slice(1))).length, 1, href);
        }
    }
    for (const href of required) assert.ok(links.has(href), href);
}
checkLinks(page, "quality", [
    "/upgrade-023/", "/quality/v0.23.0.json",
    "/quality-preview/", "/upgrade-022/",
    ...["v0.16.0", "v0.17.0", "v0.18.0", "v0.18.0-cases", "v0.19.0", "v0.20.0", "v0.21.0", "v0.22.0"]
        .map(name => "/quality/" + name + ".json"),
]);
checkLinks(previewPage, "quality-preview", [
    "/quality/", "/upgrade-022/", "/upgrade-022/#count-a-blocked-entry-once",
    "/upgrade-022/#recognize-an-incomplete-report",
]);
checkLinks(built("upgrade-022"), "upgrade-022", ["/quality/", "/quality-preview/"]);
console.log("Quality checks passed for", count, "release metrics,", previewCount,
    "preview metrics and", historical, "historical values.");

const draftSlug = "quality-preview-023";
const draftJSON = "/quality/v0.23.0-preview.json";
if (process.argv.includes("--preview-023")) {
    const draft = built(draftSlug);
    checkLinks(draft, draftSlug, ["/quality/", "/quality/v0.22.0.json", draftJSON]);
    assert.deepEqual(readFileSync("dist" + draftJSON), readFileSync("scripts/preview-023/v0.23.0-preview.json"));
    const source = readFileSync("scripts/preview-023/v0.23.0-stage11.md", "utf8");
    const cells = source.split("\n").filter(line => line.startsWith("|") && !/^[-|: ]+$/.test(line))
        .map(line => line.slice(1, -1).split("|").map(cell => cell.trim().replaceAll("`", "")));
    assert.ok(cells.length > 0);
    assert.deepEqual(tags(draft, "tr").map(row => tags(row, "th").concat(tags(row, "td")).map(text)), cells);
    const commands = find(draft, node => attr(node, "class") === "ec-line")
        .map(line => find(line, n => n.nodeName === "#text").map(n => n.value).join(""));
    for (const flags of ["en --top 50", "ru --top 50", "--format json --top 50", "--format json --no-wmn --top 50"]) {
        assert.ok(commands.includes("adler --coverage " + flags), flags);
    }
    console.log("Draft preview passed for", cells.length, "table rows, four examples and the release fallback.");
} else {
    assert.ok(!existsSync("dist/" + draftSlug) && !existsSync("dist" + draftJSON), "Unapproved draft in release build");
}

if (process.argv.includes("--preview-024")) {
    const guide = built("integrate");
    const preview = built("quality-preview-024");
    checkLinks(guide, "integrate", ["/usage/", "/embedding/", "/web-ui/", "/quality-preview-024/"]);
    checkLinks(preview, "quality-preview-024", ["/integrate/", "/quality/", "/quality/v0.23.0.json", "/quality/v0.24.0-preview.json"]);
    assert.ok(tags(built("usage"), "a").some(a => attr(a, "href") === "/integrate/"));
    assert.deepEqual(readFileSync("dist/quality/v0.24.0-preview.json"), readFileSync("scripts/preview-024/v0.24.0-preview.json"));
    const source = file => readFileSync("scripts/preview-024/" + file, "utf8");
    const cells = source("v0.24.0-quality-preview.md").split("\n")
        .filter(line => line.startsWith("|") && !/^[-|: ]+$/.test(line))
        .map(line => line.slice(1, -1).split("|").map(cell => cell.trim()));
    assert.deepEqual(tags(preview, "tr").map(row => tags(row, "th").concat(tags(row, "td")).map(text)), cells);
    const commands = find(guide, n => attr(n, "class") === "ec-line")
        .map(line => find(line, n => n.nodeName === "#text").map(n => n.value).join(""));
    const expected = Array.from(source("integrate.md").matchAll(/^```sh\n([\s\S]*?)^```$/gm), m => m[1].trim().split("\n")).flat();
    assert.equal(expected.length, 7);
    assert.deepEqual(commands, expected);
    const tools = readFileSync("src/content/docs/usage.md", "utf8").split("**Tools**")[1].split("**Resources**")[0];
    assert.deepEqual([...tools.matchAll(/^- `(\w+)`/gm)].map(m => m[1]).sort(),
        ["catalog_coverage", "diff_scans", "doctor_check", "get_investigation_report",
         "get_scan_history", "list_sites", "scan_batch", "scan_username"]);
    for (const file of ["dist/integrate/index.html", "dist/quality-preview-024/index.html"]) {
        assert.doesNotMatch(readFileSync(file, "utf8"), /private-guide-24-canary|\/Users\/|\/home\/|fixture\.invalid/);
    }
    console.log("v0.24 draft passed", cells.length, "quality rows and", commands.length, "commands.");
} else {
    for (const file of ["dist/integrate", "dist/quality-preview-024", "dist/quality/v0.24.0-preview.json"]) {
        assert.ok(!existsSync(file), "Unapproved preview in release build");
    }
}
