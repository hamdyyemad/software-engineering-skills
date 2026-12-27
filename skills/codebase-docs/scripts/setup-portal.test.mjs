import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { SetupRefused, setupPortal } from "./setup-portal.mjs";

const SKILL = join(dirname(fileURLToPath(import.meta.url)), "..");

/** A copy of the skill's assets with a SKILL.md at version 1.0.0, made once for all tests. */
const skillDir = (() => {
  const dir = mkdtempSync(join(tmpdir(), "codebase-docs-skill-"));
  cpSync(join(SKILL, "assets"), join(dir, "assets"), { recursive: true });
  writeFileSync(join(dir, "SKILL.md"), '---\nname: codebase-docs\ndescription: test\nmetadata:\n  version: "1.0.0"\n---\n\n# Skill\n');
  return dir;
})();

/** An empty repo folder named `name`, in a fresh temp folder. */
function repo(name = "acme") {
  const dir = join(mkdtempSync(join(tmpdir(), "setup-portal-")), name);
  mkdirSync(dir);
  return dir;
}
const read = (...p) => readFileSync(join(...p), "utf8");
const json = (...p) => JSON.parse(read(...p));

test("installs the portal files, portal.json and the history README", () => {
  const r = repo();
  const result = setupPortal({ repo: r, name: "Acme", skillDir });
  for (const f of ["index.html", "site/lib/notes.js", "site/tools/build.mjs", "site/tools/serve.mjs", "site/tools/bundle.mjs", "site/vendor/mermaid.min.js", "site/vendor/marked.umd.js", "site/vendor/LICENSES.md"])
    assert.ok(existsSync(join(r, "docs", f)), f);
  assert.deepEqual(json(r, "docs", "portal.json"), { name: "Acme", tagline: "", home: { diagrams: [] }, portalVersion: "1.0.0" });
  assert.ok(existsSync(join(r, ".visualizer-history", "README.md")));
  for (const f of ["docs/index.html", "docs/portal.json", ".visualizer-history/README.md"]) assert.ok(result.created.includes(f), f);
  assert.deepEqual(result.replaced, []);
});

test("ships the portal's own tests, which the test:docs script runs", () => {
  const r = repo();
  setupPortal({ repo: r, name: "Acme", skillDir });
  assert.ok(existsSync(join(r, "docs", "site", "tools", "bundle.test.mjs")));
});

test("the portal's scripts load in a repo whose package.json says \"type\": \"module\"", () => {
  const r = repo();
  writeFileSync(join(r, "package.json"), JSON.stringify({ name: "acme", type: "module" }, null, 2) + "\n");
  setupPortal({ repo: r, name: "Acme", skillDir });
  // serve.mjs loads notes.js this way; as ESM, notes.js has no `this` and throws.
  const tools = join(r, "docs", "site", "tools", "x.mjs");
  const code = `const { createRequire } = require("node:module");
    const notes = createRequire(${JSON.stringify(tools)})("../lib/notes.js");
    if (typeof notes.isValidAction !== "function") process.exit(2);`;
  const run = spawnSync(process.execPath, ["-e", code], { cwd: r, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
});

test("defaults the name to the repo folder name", () => {
  const r = repo("tasklist");
  setupPortal({ repo: r, skillDir });
  assert.equal(json(r, "docs", "portal.json").name, "tasklist");
});

test("adds the three package.json scripts when free, keeping indent and final newline", () => {
  const r = repo();
  writeFileSync(join(r, "package.json"), JSON.stringify({ name: "acme", scripts: { start: "node app.js" } }, null, 4) + "\n");
  const result = setupPortal({ repo: r, name: "Acme", skillDir });
  const text = read(r, "package.json");
  assert.match(text, /^\{\n {4}"name"/);
  assert.ok(text.endsWith("}\n"));
  assert.deepEqual(JSON.parse(text).scripts, {
    start: "node app.js",
    docs: "node docs/site/tools/serve.mjs",
    "docs:build": "node docs/site/tools/build.mjs",
    "test:docs": "node --test docs/site/lib/notes.test.mjs docs/site/tools/bundle.test.mjs docs/site/tools/serve.test.mjs",
  });
  assert.ok(result.created.includes("package.json scripts: docs, docs:build, test:docs"));
});

test("keeps an existing docs script and reports it skipped", () => {
  const r = repo();
  writeFileSync(join(r, "package.json"), JSON.stringify({ scripts: { docs: "vitepress dev" } }, null, 2));
  const result = setupPortal({ repo: r, name: "Acme", skillDir });
  const text = read(r, "package.json");
  const scripts = JSON.parse(text).scripts;
  assert.equal(scripts.docs, "vitepress dev");
  assert.equal(scripts["docs:build"], "node docs/site/tools/build.mjs");
  assert.ok(result.skipped.some((s) => s.includes('"docs"')));
  assert.equal(text.endsWith("\n"), false, "a file without a final newline keeps having none");
});

test("upgrade replaces only portal files, keeps notes and portal.json fields", () => {
  const r = repo();
  mkdirSync(join(r, "docs", "business"), { recursive: true });
  mkdirSync(join(r, ".visualizer-history", "business"), { recursive: true });
  const seed = { name: "Mine", tagline: "t", home: { diagrams: ["x"] }, portalVersion: "0.9.0", documentedAt: "abc" };
  writeFileSync(join(r, "docs", "portal.json"), JSON.stringify(seed, null, 4) + "\n");
  const note = '{"id":"a1","type":"add"}\n';
  writeFileSync(join(r, ".visualizer-history", "business", "01-a.md.jsonl"), note);
  writeFileSync(join(r, ".visualizer-history", "README.md"), "my own words\n");
  const doc = "# 01. A\n\nText.\n";
  writeFileSync(join(r, "docs", "business", "01-a.md"), doc);
  writeFileSync(join(r, "docs", "index.html"), "<!DOCTYPE html>\n<!-- codebase-docs portal -->\n<p>old</p>\n");

  const result = setupPortal({ repo: r, skillDir });

  const text = read(r, "docs", "portal.json");
  assert.deepEqual(JSON.parse(text), { ...seed, portalVersion: "1.0.0" });
  assert.match(text, /^\{\n {4}"name"/);
  assert.equal(read(r, ".visualizer-history", "business", "01-a.md.jsonl"), note);
  assert.equal(read(r, ".visualizer-history", "README.md"), "my own words\n");
  assert.equal(read(r, "docs", "business", "01-a.md"), doc);
  assert.ok(read(r, "docs", "index.html").includes("window.DOCS_PORTAL"));
  assert.ok(result.replaced.includes("docs/index.html"));
  assert.equal(result.created.includes("docs/portal.json"), false);
});

test("refuses an index.html that isn't the portal's", () => {
  const r = repo();
  mkdirSync(join(r, "docs"));
  writeFileSync(join(r, "docs", "index.html"), "<!DOCTYPE html>\n<h1>Our site</h1>\n");
  assert.throws(() => setupPortal({ repo: r, name: "Acme", skillDir }), (e) => e instanceof SetupRefused && /index\.html/.test(e.message) && /--dir project-docs/.test(e.message));
  assert.equal(existsSync(join(r, "docs", "portal.json")), false);
  assert.equal(existsSync(join(r, "docs", "site")), false);
  assert.equal(existsSync(join(r, ".visualizer-history")), false);
});

test("refuses a site generator's folder", () => {
  const cases = [
    ["docusaurus.config.js", (r) => writeFileSync(join(r, "docusaurus.config.js"), "module.exports = {};\n")],
    ["mkdocs.yml", (r) => writeFileSync(join(r, "mkdocs.yml"), "site_name: x\n")],
    ["_config.yml", (r) => { mkdirSync(join(r, "docs")); writeFileSync(join(r, "docs", "_config.yml"), "theme: x\n"); }],
    [".vitepress", (r) => mkdirSync(join(r, "docs", ".vitepress"), { recursive: true })],
    ["conf.py", (r) => { mkdirSync(join(r, "docs")); writeFileSync(join(r, "docs", "conf.py"), "project = 'x'\n"); }],
    [".vuepress", (r) => mkdirSync(join(r, "docs", ".vuepress"), { recursive: true })],
    [".nojekyll", (r) => { mkdirSync(join(r, "docs")); writeFileSync(join(r, "docs", ".nojekyll"), ""); }],
    ["CNAME", (r) => { mkdirSync(join(r, "docs")); writeFileSync(join(r, "docs", "CNAME"), "docs.example.com\n"); }],
  ];
  for (const [found, make] of cases) {
    const r = repo();
    make(r);
    assert.throws(() => setupPortal({ repo: r, name: "Acme", skillDir }), (e) => e instanceof SetupRefused && e.message.includes(found), found);
    assert.equal(existsSync(join(r, "docs", "index.html")), false, found);
  }
});

test("refuses a --dir that isn't one folder under the repo", () => {
  for (const dir of ["../x", "a/b", "a\\b", "", ".", ".."]) {
    const r = repo();
    assert.throws(() => setupPortal({ repo: r, dir, name: "Acme", skillDir }), SetupRefused, JSON.stringify(dir));
  }
});

test("installs into another folder with --dir project-docs", () => {
  const r = repo();
  writeFileSync(join(r, "mkdocs.yml"), "site_name: x\n"); // the default docs/ is taken; project-docs/ is not mkdocs'
  writeFileSync(join(r, "package.json"), "{}\n");
  assert.throws(() => setupPortal({ repo: r, name: "Acme", skillDir }), SetupRefused);
  setupPortal({ repo: r, dir: "project-docs", name: "Acme", skillDir });
  assert.ok(existsSync(join(r, "project-docs", "index.html")));
  assert.equal(JSON.parse(read(r, "package.json")).scripts.docs, "node project-docs/site/tools/serve.mjs");
});

test("the test:docs script names every shipped test file, so it runs on Node 18 and 20 (no --test glob)", () => {
  const r = repo();
  writeFileSync(join(r, "package.json"), "{}\n");
  setupPortal({ repo: r, name: "Acme", skillDir });
  const script = JSON.parse(read(r, "package.json")).scripts["test:docs"];
  assert.equal(script.includes("*"), false);
  for (const f of script.split(" ").slice(2)) assert.ok(existsSync(join(r, f)), f);
});

test("the history README it installs is neutral and names this install's server command", () => {
  const r = repo();
  setupPortal({ repo: r, dir: "project-docs", name: "Acme", skillDir });
  const text = read(r, ".visualizer-history", "README.md");
  assert.match(text, /node project-docs\/site\/tools\/serve\.mjs/);
  assert.doesNotMatch(text, /pnpm|Jobak|Steel|company-research|<docs>/i);
});
