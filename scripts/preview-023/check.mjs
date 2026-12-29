// Only the isolated preview build ever receives this draft. Production
// builds keep the release page and its archived v0.22.0 preview intact.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pins from "./pins.json" with { type: "json" };

const source = name => readFileSync(join(import.meta.dirname, name), "utf8");
const hash = value => createHash("sha256").update(value).digest("hex");
const file = "v0.23.0-preview.json";
const current = "/quality/v0.22.0.json";
const stable = readFileSync("public" + current, "utf8");
const fallback = { tag: "v0.22.0", schema_version: 2, sha256: hash(stable) };
const draft = "/quality/" + file;
const markdown = source("v0.23.0-stage11.md");
const json = source(file);

function select(report, page) {
    if (!report || !page || hash(report) !== pins.json || hash(page) !== pins.markdown) return current;
    const data = JSON.parse(report);
    if (data.tag !== "v0.23.0" || data.status !== "preview" || data.schema_version !== 3 ||
        data.reviewed_at !== "2026-12-29" || data.revision !== "18d43f0a59caea94be44c93d199417c4f219f93a")
        return current;
    assert.deepEqual(data.fallback, fallback);
    assert.deepEqual(Object.keys(data.sections).sort(), ["ledger", "metadata", "panel", "scope", "synthetic"]);
    return draft;
}

assert.equal(select(stable, markdown), current);
assert.equal(select(null, markdown), current);
assert.equal(select(json, null), current);
assert.equal(select(json.replace("v0.23.0", "v0.22.0"), markdown), current);
assert.equal(select(json, markdown + "unreviewed change"), current);
assert.equal(select(json, markdown), draft, "Stale draft. Use /quality/ until both files are reviewed.");

const workspace = mkdtempSync(join(tmpdir(), "adler-preview-"));
try {
    for (const name of ["src", "public", "scripts", "package.json", "astro.config.mjs", "tsconfig.json", "node_modules"]) {
        cpSync(name, join(workspace, name), {
            recursive: true, verbatimSymlinks: true,
            filter: path => !/^node_modules\/\.(astro|vite)/.test(path),
        });
    }
    writeFileSync(join(workspace, "public", draft), json);
    const page = markdown.replace(/^# .+\n/, "").replace("(evidence/v0.23.0/" + file + ")", "(" + draft + ")");
    writeFileSync(join(workspace, "src/content/docs/quality-preview-023.md"), `---
title: v0.23.0 quality preview
description: Review the local candidate alongside the last stable report.
---

**Local preview.** For the released version, see the [current report](/quality/)
or [download the stable JSON](${current}).

${page}`);
    for (const args of [["node_modules/astro/bin/astro.mjs", "build"], ["scripts/check-quality.mjs", "--preview-023"]]) {
        execFileSync(process.execPath, args, {
            cwd: workspace, stdio: "inherit", env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
        });
    }
} finally {
    rmSync(workspace, { recursive: true, force: true });
}
