// Copy reviewed, generated inputs only. No source is executed across repositories.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename, join } from "node:path";
import assert from "node:assert/strict";

const pins = {};
const repo = process.argv.slice(2).find(arg => arg !== "--write") ?? "../repo";
const approved = JSON.parse(readFileSync(join(repo, "docs/evidence/v0.24.0/stage07/pins.json")));
for (const name of ["integrate.md", "v0.24.0-quality-preview.md", "evidence/v0.24.0/v0.24.0-preview.json"]) {
    const bytes = readFileSync(join(repo, "docs", name));
    const path = join(import.meta.dirname, basename(name));
    pins[basename(name)] = createHash("sha256").update(bytes).digest("hex");
    assert.equal(pins[basename(name)], approved[basename(name)], name);
    if (process.argv.includes("--write")) writeFileSync(path, bytes);
    else assert.deepEqual(readFileSync(path), bytes, name);
}
const file = join(import.meta.dirname, "pins.json");
if (process.argv.includes("--write")) writeFileSync(file, JSON.stringify(pins, null, 2) + "\n");
else assert.deepEqual(JSON.parse(readFileSync(file)), pins);
