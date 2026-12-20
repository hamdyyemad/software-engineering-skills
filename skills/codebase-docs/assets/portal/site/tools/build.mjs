#!/usr/bin/env node
/*
 * Builds what the portal (<docs>/index.html) reads, and checks the docs.
 *
 * Usage (from the repo root):  node <docs>/site/tools/build.mjs
 *
 * 1. Bundles portal.json, every .md under the docs folder (but site/ and
 *    dot-folders) and the notes in .visualizer-history/ into
 *    <docs>/site/data/docs.js, so the portal opens with a double-click and
 *    shows the notes (read-only).
 * 2. Checks every relative link: the file must exist and, for a link to a
 *    bundled .md, its #anchor must be one of that file's heading ids (GitHub's
 *    rules, the same function the portal uses).
 * 3. Checks every Mermaid diagram for the mistakes that stop it drawing: a
 *    missing <!-- diagram: name --> marker, a name used twice, the node id
 *    "call", a ";" in a sequence message, an undeclared class.
 *
 * Exits 1 on an invalid portal.json, a broken link or a diagram problem.
 * To add or change notes, run the local server instead: node <docs>/site/tools/serve.mjs
 */
import { mkdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { bundleDocs, checkLinks, lintDiagrams, orphanedHistory, writeBundle } from "./bundle.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DOCS = resolve(HERE, "..", "..");
const HISTORY = resolve(DOCS, "..", ".visualizer-history");
const OUT = join(DOCS, "site", "data", "docs.js");

let bundle;
try {
  bundle = bundleDocs(DOCS, HISTORY);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
mkdirSync(dirname(OUT), { recursive: true });
writeBundle(bundle, OUT);

const diagrams = bundle.docs.reduce((sum, d) => sum + d.diagrams, 0);
const notes = Object.values(bundle.history).reduce((sum, actions) => sum + actions.length, 0);
console.log(
  `${bundle.config.name} docs: ${bundle.docs.length} documents, ${diagrams} diagrams, ${notes} note actions → ${relative(process.cwd(), OUT).split("\\").join("/")}`,
);

const orphaned = orphanedHistory(bundle);
if (orphaned.length) {
  console.warn(
    `notes: ${orphaned.length} doc(s) with notes no longer exist (renamed or deleted?). The portal lists them under Notes; ` +
      `move the file in .visualizer-history/ to follow a renamed doc:\n  ` + orphaned.join("\n  "),
  );
}

let failed = false;
const broken = checkLinks(bundle.docs, DOCS);
if (broken.length) {
  console.error(`\n${broken.length} broken link(s):\n  ` + broken.join("\n  "));
  failed = true;
} else console.log("links: all relative links and anchors resolve");

const problems = lintDiagrams(bundle.docs);
if (problems.length) {
  console.error(`\n${problems.length} diagram problem(s):\n  ` + problems.join("\n  "));
  failed = true;
} else console.log("diagrams: every diagram is named once and free of known Mermaid traps");

if (failed) process.exit(1);
