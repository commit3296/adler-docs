// Inspect the built HTML independently of Astro. Do not run any page scripts.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parse } from "parse5";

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
const report = download("v0.21.0-preview.json", "7d0d73f11b4f1b95f2c67f2e15ce40e24e25c932db9c286b9832cca98f125892");
const archive = [
    download("v0.18.0-cases.json", "6ab7e61c4183fb71cac0821b36a4d1859866947e8caa77d2f213d6fc3ec77404"),
    download("v0.19.0.json", "3739aaaa71b36630e31eb58a0dfa34b1b3270550f6a82278b09b1e82c692fd1a"),
    download("v0.20.0.json", "f908b4da3ec30513cecf9a4ab1c58252a0e8a771ec4fc437a20ec841d9da1af8"),
];
const page = parse(readFileSync("dist/quality/index.html", "utf8"));
assert.equal(field(page, "data-revision"), report.revision);
const sections = by(page, "data-section");
assert.deepEqual(sections.map(n => attr(n, "data-section")), Object.keys(report.sections));
let count = 0;
for (const section of sections) {
    const key = attr(section, "data-section");
    const data = report.sections[key];
    assert.equal(text(tags(section, "h3")[0]), data.title);
    assert.equal(field(section, "data-tag"), data.tag);
    assert.equal(field(section, "data-denominator"), String(data.denominator));
    assert.equal(text(by(section, "data-unit")[0]), data.unit);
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

const tables = by(page, "data-historical");
assert.equal(tables.length, 2);
let historical = 0;
for (const table of tables) {
    const metadata = attr(table, "data-historical") === "metadata";
    const rows = by(table, "data-key");
    assert.equal(rows.length, metadata ? 9 : 6);
    for (const row of rows) {
        const key = attr(row, "data-key");
        const expected = archive.map(r => (metadata ? r.metadata.totals : r.synthetic)[key].toLocaleString("en-US"));
        assert.deepEqual(tags(row, "td").map(text), expected, key);
        historical += expected.length;
    }
}

const links = new Set(tags(page, "a").map(n => attr(n, "href")).filter(Boolean));
for (const href of links) {
    const url = new URL(href, "https://adler-docs.pages.dev/quality/");
    if (url.origin !== "https://adler-docs.pages.dev") continue;
    let path = join("dist", decodeURIComponent(url.pathname));
    if (statSync(path).isDirectory()) path = join(path, "index.html");
    assert.ok(statSync(path).isFile(), href);
    if (url.hash) {
        const target = parse(readFileSync(path, "utf8"));
        assert.equal(find(target, n => attr(n, "id") === decodeURIComponent(url.hash.slice(1))).length, 1, href);
    }
}
for (const name of ["v0.21.0-preview", "v0.20.0", "v0.19.0", "v0.18.0-cases"]) {
    assert.ok(links.has("/quality/" + name + ".json"), name);
}
console.log("Quality checks passed for", count, "preview metrics and", historical, "historical values.");
