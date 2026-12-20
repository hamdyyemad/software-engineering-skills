import { strict as assert } from "node:assert";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { test } from "node:test";

import { bundleDocs, bundleScript, checkLinks, lintDiagrams, orphanedHistory, readConfig } from "./bundle.mjs";

/**
 * A docs folder with four docs (one in guides/, outside business/technical), one broken anchor,
 * a .md under site/ and one under a dot-folder (both not docs), and a history file with one good and one bad line.
 */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "docs-bundle-"));
  const docs = join(root, "docs");
  const history = join(root, ".visualizer-history");
  mkdirSync(join(docs, "business"), { recursive: true });
  mkdirSync(join(docs, "technical"), { recursive: true });
  mkdirSync(join(history, "business"), { recursive: true });
  writeFileSync(join(docs, "README.md"), "# Docs\n\nSee [a](business/01-a.md).\n");
  writeFileSync(join(docs, "business", "01-a.md"), "# 01. A\n\nSee [x](../technical/x.md#missing).\n");
  writeFileSync(join(docs, "technical", "x.md"), "# X\n\n## Real\n\nText.\n");
  mkdirSync(join(docs, "guides"), { recursive: true });
  mkdirSync(join(docs, "site", "data"), { recursive: true });
  mkdirSync(join(docs, ".hidden"), { recursive: true });
  writeFileSync(join(docs, "guides", "setup.md"), "# Setup\n\nText.\n");
  writeFileSync(join(docs, "site", "data", "x.md"), "# Not a doc\n");
  writeFileSync(join(docs, ".hidden", "y.md"), "# Not a doc either\n");
  const good = { id: "a1", at: "2026-12-15T10:00:00.000Z", type: "add", note: { kind: "highlight", color: "yellow", quote: "See" } };
  writeFileSync(join(history, "business", "01-a.md.jsonl"), JSON.stringify(good) + "\n{bad\n");
  return { root, docs, history };
}

test("bundleDocs reads every doc, README first, with no code-map data", () => {
  const { docs, history } = fixture();
  const bundle = bundleDocs(docs, history);
  assert.equal(bundle.docs.length, 4);
  assert.equal(bundle.docs[0].path, "README.md");
  assert.equal("code" in bundle, false);
  assert.equal(bundle.docs.find((d) => d.path === "technical/x.md").title, "X");
});

test("bundleDocs carries each doc's history, skipping lines that aren't JSON", () => {
  const { docs, history } = fixture();
  const bundle = bundleDocs(docs, history);
  assert.equal(bundle.history["business/01-a.md"].length, 1);
  assert.equal(bundle.history["business/01-a.md"][0].id, "a1");
});

test("checkLinks reports a link to a heading that doesn't exist", () => {
  const { docs, history } = fixture();
  const broken = checkLinks(bundleDocs(docs, history).docs, docs);
  assert.equal(broken.length, 1);
  assert.match(broken[0], /no heading #missing/);
});

test("bundleScript sets window.DOCS_PORTAL", () => {
  const { docs, history } = fixture();
  const script = bundleScript(bundleDocs(docs, history));
  assert.ok(script.split("\n").find((l) => !l.startsWith("/*")).startsWith("window.DOCS_PORTAL = "));
  const window = {};
  new Function("window", script)(window);
  assert.equal(window.DOCS_PORTAL.docs.length, 4);
});

test("orphanedHistory names the history kept for a doc that no longer exists, so its notes aren't lost", () => {
  const { docs, history } = fixture();
  mkdirSync(join(history, "business"), { recursive: true });
  const note = { id: "o1", at: "2026-12-15T10:00:00.000Z", type: "add", note: { kind: "comment", color: "pink", quote: "Old text", comment: "Still here" } };
  writeFileSync(join(history, "business", "02-renamed.md.jsonl"), JSON.stringify(note) + "\n");
  const bundle = bundleDocs(docs, history);
  assert.equal(bundle.history["business/02-renamed.md"][0].id, "o1");
  assert.deepEqual(orphanedHistory(bundle), ["business/02-renamed.md"]);
});

test("bundleDocs includes docs in any folder but site/ and dot-folders", () => {
  const { docs, history } = fixture();
  const bundle = bundleDocs(docs, history);
  const paths = bundle.docs.map((d) => d.path);
  assert.ok(paths.includes("guides/setup.md"));
  assert.equal(paths.some((p) => p.startsWith("site/") || p.startsWith(".hidden/")), false);
  const setup = bundle.docs.find((d) => d.path === "guides/setup.md");
  assert.equal(setup.area, "guides");
  assert.equal(setup.group, "");
});

test("readConfig defaults when portal.json is missing", () => {
  const { root, docs } = fixture();
  assert.deepEqual(readConfig(docs), {
    name: basename(root),
    tagline: "",
    home: { diagrams: [] },
    portalVersion: null,
    documentedAt: null,
  });
});

test("readConfig keeps given fields and fills the rest", () => {
  const { docs } = fixture();
  writeFileSync(join(docs, "portal.json"), JSON.stringify({ name: "Acme" }));
  const config = readConfig(docs);
  assert.equal(config.name, "Acme");
  assert.deepEqual(config.home.diagrams, []);
  assert.equal(config.tagline, "");
});

test("readConfig names the file on invalid JSON", () => {
  const { docs } = fixture();
  writeFileSync(join(docs, "portal.json"), "{ name: Acme");
  assert.throws(() => readConfig(docs), /portal\.json is not valid JSON/);
});

test("bundleDocs carries the config", () => {
  const { docs, history } = fixture();
  writeFileSync(join(docs, "portal.json"), JSON.stringify({ name: "Acme" }));
  assert.equal(bundleDocs(docs, history).config.name, "Acme");
});

const FE = "classDef fe fill:#dbeafe,stroke:#3b82f6";
const lint = (text) => lintDiagrams([{ path: "a.md", text }]);

test("lintDiagrams flags a diagram with no name marker", () => {
  const problems = lint("# A\n\n```mermaid\nflowchart LR\n  A --> B\n```\n");
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^a\.md:3  .*no <!-- diagram: name --> marker/);
});

test("lintDiagrams flags the node id call", () => {
  const problems = lint("<!-- diagram: a -->\n```mermaid\nflowchart LR\n  start --> call --> done\n```\n");
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^a\.md:4  .*reserved node id "call"/);
});

test("lintDiagrams flags a ; in a sequence message", () => {
  const problems = lint("<!-- diagram: a -->\n```mermaid\nsequenceDiagram\n  A->>B: save; then reply\n```\n");
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^a\.md:4  .*";" in a sequence message/);
});

test("lintDiagrams flags a class used but never declared", () => {
  const problems = lint(`<!-- diagram: a -->\n\`\`\`mermaid\nflowchart LR\n  A:::x --> B:::fe\n  ${FE}\n\`\`\`\n`);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^a\.md:4  .*class "x" is not declared/);
});

test("lintDiagrams flags the same diagram name twice", () => {
  const block = "<!-- diagram: a -->\n```mermaid\nflowchart LR\n  A --> B\n```\n";
  const problems = lintDiagrams([
    { path: "a.md", text: block },
    { path: "b.md", text: "# B\n\n" + block },
  ]);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^b\.md:3  .*diagram name "a" is used twice/);
});

test("lintDiagrams passes a clean diagram", () => {
  const text = `# A\n\n<!-- diagram: clean -->\n\n\`\`\`mermaid\nflowchart LR\n  A["call the API; then wait"]:::fe --> B:::fe\n  ${FE}\n\`\`\`\n`;
  assert.deepEqual(lint(text), []);
});

test("bundleDocs names the docs folder, so the portal can show where a doc lives", () => {
  const { docs, history } = fixture();
  assert.equal(bundleDocs(docs, history).folder, "docs");
});

test("lintDiagrams passes call where Mermaid accepts it: a shaped node, dotted and thick edge text", () => {
  for (const line of ["call[Call the API] --> B", "A -. call .-> B", "A == call ==> B", 'A -->|"call"| B'])
    assert.deepEqual(lint(`<!-- diagram: a -->\n\`\`\`mermaid\nflowchart LR\n  ${line}\n\`\`\`\n`), [], line);
});

test("lintDiagrams still flags a bare call node and a subgraph titled with call", () => {
  for (const line of ["A --> call", "A & call --> B", "subgraph Who we call", "A --> call --> B[Done]"])
    assert.equal(lint(`<!-- diagram: a -->\n\`\`\`mermaid\nflowchart LR\n  ${line}\n\`\`\`\n`).length, 1, line);
});
