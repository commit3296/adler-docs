import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pins from "./pins.json" with { type: "json" };
import stable from "../quality-release-023.json" with { type: "json" };

const read = name => readFileSync(join(import.meta.dirname, name), "utf8");
const hash = text => createHash("sha256").update(text).digest("hex");
const download = "v0.24.0-preview.json";
const report = "v0.24.0-quality-preview.md";
const guide = "integrate.md";
const files = Object.fromEntries([download, report, guide].map(name => [name, read(name)]));
const previous = JSON.parse(readFileSync("public/quality/v0.23.0.json"));
assert.equal(previous.schema_version, 3);
assert.equal(hash(readFileSync("public/quality/v0.23.0.json")), stable.sha256);
function select(inputs) {
    if (Object.keys(files).some(name => !inputs[name] || hash(inputs[name]) !== pins[name])) return previous;
    const view = JSON.parse(inputs[download]);
    assert.equal(view.schema_version, 4);
    assert.equal(view.status, "preview");
    assert.equal(view.tag, "v0.24.0");
    assert.deepEqual(view.fallback, { tag: "v0.23.0", schema_version: 3, sha256: stable.sha256 });
    assert.equal(view.claims_allowed, false);
    assert.equal(view.intake, "closed");
    assert.ok(Object.values(view.accuracy).every(x => x === null));
    return view;
}
const view = select(files);
assert.notEqual(view, previous);
for (const name of Object.keys(files)) {
    for (const replacement of [null, files[name] + " private-guide-24-canary"]) {
        assert.equal(select({ ...files, [name]: replacement }), previous);
    }
}
for (const patch of [{withdrawn:true}, {suppressed:true}, {claims_allowed:true}, {direction:"improved"}]) {
    assert.equal(select({ ...files, [download]: JSON.stringify({ ...view, ...patch }) }), previous);
}

const workspace = mkdtempSync(join(tmpdir(), "adler-docs-024-"));
try {
    for (const name of ["src", "public", "scripts", "package.json", "astro.config.mjs", "tsconfig.json", "node_modules"]) {
        cpSync(name, join(workspace, name), {
            recursive: true, verbatimSymlinks: true,
            filter: path => !/^node_modules\/\.(astro|vite)/.test(path),
        });
    }
    const save = (path, text) => writeFileSync(join(workspace, path), text);
    save("public/quality/" + download, files[download]);
    function page(path, title, intro, body) {
        save("src/content/docs/" + path + ".md",
            `---\ntitle: ${title}\ndescription: ${intro}\n---\n\n${body.replace(/^# .+\n/, "")}\n`);
    }
    page("integrate", "Integrate Adler", "Try CLI JSON, HTTP, Rust or MCP offline.",
        files[guide] + "\n[Usage](/usage/) · [HTTP reference](/web-ui/) · [Embedding](/embedding/) · [Quality preview](/quality-preview-024/)\n");
    page("quality-preview-024", "v0.24.0 quality preview", "Review the offline integration checks.",
        files[report].replace("evidence/v0.24.0/", "/quality/") +
        "\n[Integrate Adler](/integrate/) · [Stable report](/quality/) · [Stable JSON](/quality/v0.23.0.json)\n");
    save("astro.config.mjs", readFileSync("astro.config.mjs", "utf8")
        .replace('{ slug: "install" },', '{ slug: "install" }, { slug: "integrate" },'));
    for (const args of [["node_modules/astro/bin/astro.mjs", "build"], ["scripts/check-quality.mjs", "--preview-024"]]) {
        execFileSync(process.execPath, args, {
            cwd: workspace, stdio: "inherit", env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
        });
    }
    if (process.argv.includes("--serve")) {
        // Keep the CLI in the foreground so cleanup follows server shutdown.
        const child = spawn(process.execPath, ["node_modules/astro/bin/astro.mjs", "preview",
            "--ignore-lock", "--host", "127.0.0.1"], {
            cwd: workspace, stdio: "inherit", env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
        });
        // npm and the terminal may both forward Ctrl+C. Keep the handlers
        // installed through cleanup so a second signal cannot interrupt it.
        let stopping = false;
        function stop() {
            if (!stopping) child.kill("SIGTERM");
            stopping = true;
        }
        process.on("SIGINT", stop);
        process.on("SIGTERM", stop);
        await new Promise((resolve, reject) => {
            child.on("error", reject);
            child.on("exit", code => code && !stopping ? reject(new Error(`Preview exited with ${code}`)) : resolve());
        });
    }
} finally {
    rmSync(workspace, {recursive: true, force: true});
}
