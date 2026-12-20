#!/usr/bin/env node
/*
 * Installs the docs portal into a repository, or upgrades one installed before.
 *
 * Usage:  node <skill>/scripts/setup-portal.mjs --repo <path> [--dir <folder>] [--name "<Project>"]
 *
 * - Copies the portal (index.html, site/lib, site/tools, site/vendor) into <repo>/<dir>/
 *   (default docs/). On an upgrade those files are replaced; nothing else is.
 * - <dir>/portal.json: created with the name when absent; when present only
 *   portalVersion changes, every other field and the file's indent are kept.
 * - <repo>/.visualizer-history/README.md: created when absent. Notes are never touched.
 * - package.json, when there is one: adds the scripts docs, docs:build and test:docs
 *   when those names are free, keeping the file's indent and final newline.
 *
 * Refuses, writing nothing, when the folder belongs to something else: an index.html
 * that isn't this portal's, a site generator's source (Docusaurus, MkDocs, VitePress,
 * VuePress, Jekyll, Sphinx) or a published GitHub Pages folder (.nojekyll, CNAME).
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const MARKER = "<!-- codebase-docs portal -->";
const PORTAL_PARTS = ["index.html", "site/lib", "site/tools", "site/vendor"];
const DOCUSAURUS = ["docusaurus.config.js", "docusaurus.config.ts", "docusaurus.config.mjs"];

/** Setup stopped before writing anything; the message says why and what to do. */
export class SetupRefused extends Error {
  constructor(message) {
    super(message);
    this.name = "SetupRefused";
  }
}

const toPosix = (p) => p.split(sep).join("/");

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? files(full) : [full];
  });
}

/** The skill's version, from SKILL.md's frontmatter metadata.version. */
export function skillVersion(skillDir) {
  const text = readFileSync(join(skillDir, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
  const front = text.match(/^---\n([\s\S]*?)\n---/);
  const version = front?.[1].match(/^metadata:[ \t]*\n(?:[ \t]+.*\n)*?[ \t]+version:[ \t]*["']?([^"'\s]+)["']?/m);
  if (!version) throw new Error(`${join(skillDir, "SKILL.md")} has no metadata.version in its frontmatter`);
  return version[1];
}

/** A JSON file's text, parsed, with what it takes to write it back the same way. */
function readJson(file, label) {
  const text = readFileSync(file, "utf8");
  let value;
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new SetupRefused(`${label} is not valid JSON (${error.message}). Fix it, then run setup again. Nothing was written.`);
  }
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new SetupRefused(`${label} is not a JSON object. Fix it, then run setup again. Nothing was written.`);
  const indent = text.match(/^\uFEFF?\{\r?\n([ \t]+)\S/)?.[1] ?? (text.includes("\n") ? "  " : 2);
  return { value, indent, eol: text.includes("\r\n") ? "\r\n" : "\n", finalNewline: /\n$/.test(text) };
}
function writeJson(file, { value, indent, eol, finalNewline }) {
  let text = JSON.stringify(value, null, indent);
  if (eol === "\r\n") text = text.replace(/\n/g, "\r\n");
  writeFileSync(file, text + (finalNewline ? eol : ""));
}

/** Why <repo>/<dir> can't hold the portal, or null when it can. */
function takenBecause(repo, dir) {
  const docs = join(repo, dir);
  const index = join(docs, "index.html");
  if (existsSync(index)) {
    const head = readFileSync(index, "utf8").split(/\r?\n/).slice(0, 5);
    if (!head.some((line) => line.trim() === MARKER)) return `${dir}/index.html exists and isn't this portal's`;
  }
  // Docusaurus, MkDocs, VitePress, VuePress, Jekyll, Sphinx; .nojekyll and CNAME mark a GitHub Pages site.
  for (const name of [...DOCUSAURUS, "mkdocs.yml", ".vitepress", ".vuepress", "_config.yml", "conf.py", ".nojekyll", "CNAME"])
    if (existsSync(join(docs, name))) return `${dir}/${name} (a site generator's or a published site's folder)`;
  // A generator configured at the repo root builds its site from docs/.
  if (dir === "docs")
    for (const name of [...DOCUSAURUS, "mkdocs.yml"])
      if (existsSync(join(repo, name))) return `${name} at the repository root (its site is built from docs/)`;
  return null;
}

/**
 * Installs or upgrades the portal in <repo>/<dir>. Returns what it did, as paths
 * relative to the repo: created, replaced, and skipped (left as they were, with why).
 */
export function setupPortal({ repo, dir = "docs", name, skillDir }) {
  repo = resolve(repo);
  if (!existsSync(repo) || !statSync(repo).isDirectory()) throw new SetupRefused(`${repo} is not a folder.`);
  if (typeof dir !== "string" || !dir || dir === "." || dir === ".." || /[\\/:]/.test(dir))
    throw new SetupRefused(`--dir must be one folder directly under the repository, like docs or project-docs (got ${JSON.stringify(dir)}). Nothing was written.`);
  const docs = join(repo, dir);
  if (existsSync(docs) && !statSync(docs).isDirectory()) throw new SetupRefused(`${dir} exists and is a file. Choose another folder, e.g. --dir project-docs. Nothing was written.`);
  const taken = takenBecause(repo, dir);
  if (taken)
    throw new SetupRefused(`${dir}/ is taken: found ${taken}. Nothing was written. Install the portal in another folder, e.g. --dir project-docs.`);

  // Read everything that could refuse before writing anything.
  const version = skillVersion(skillDir);
  const portalJson = join(docs, "portal.json");
  const config = existsSync(portalJson) ? readJson(portalJson, `${dir}/portal.json`) : null;
  const packageFile = join(repo, "package.json");
  const pkg = existsSync(packageFile) ? readJson(packageFile, "package.json") : null;

  const result = { created: [], replaced: [], skipped: [] };
  const rel = (full) => toPosix(relative(repo, full));

  const source = join(skillDir, "assets", "portal");
  for (const part of PORTAL_PARTS) {
    const from = join(source, part);
    for (const file of statSync(from).isDirectory() ? files(from) : [from]) {
      const to = join(docs, relative(source, file));
      (existsSync(to) ? result.replaced : result.created).push(rel(to));
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(file, to);
    }
  }

  if (config) {
    config.value = { ...config.value, portalVersion: version };
    writeJson(portalJson, config);
    result.replaced.push(`${rel(portalJson)} (portalVersion only)`);
  } else {
    const value = { name: name?.trim() || basename(repo), tagline: "", home: { diagrams: [] }, portalVersion: version };
    writeJson(portalJson, { value, indent: 2, eol: "\n", finalNewline: true });
    result.created.push(rel(portalJson));
  }

  const historyReadme = join(repo, ".visualizer-history", "README.md");
  if (existsSync(historyReadme)) result.skipped.push(`${rel(historyReadme)} (kept as it is)`);
  else {
    mkdirSync(dirname(historyReadme), { recursive: true });
    const readme = readFileSync(join(skillDir, "assets", "visualizer-history-README.md"), "utf8");
    writeFileSync(historyReadme, readme.replaceAll("<docs>", dir));
    result.created.push(rel(historyReadme));
  }

  if (pkg) {
    const tests = files(join(source, "site"))
      .filter((f) => f.endsWith(".test.mjs"))
      .map((f) => `${dir}/${toPosix(relative(source, f))}`)
      .sort();
    const wanted = {
      docs: `node ${dir}/site/tools/serve.mjs`,
      "docs:build": `node ${dir}/site/tools/build.mjs`,
      // Each test file by name: a --test glob needs Node 21+, and the portal supports Node 18+.
      "test:docs": `node --test ${tests.join(" ")}`,
    };
    const scripts = pkg.value.scripts && typeof pkg.value.scripts === "object" ? { ...pkg.value.scripts } : {};
    const added = [];
    for (const [key, command] of Object.entries(wanted)) {
      if (key in scripts) result.skipped.push(`package.json script "${key}" (already taken: ${scripts[key]})`);
      else {
        scripts[key] = command;
        added.push(key);
      }
    }
    if (added.length) {
      pkg.value = { ...pkg.value, scripts };
      writeJson(packageFile, pkg);
      result.created.push(`package.json scripts: ${added.join(", ")}`);
    }
  }
  return result;
}

// ── Run from the command line ──
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const option = (flag) => {
    const at = args.indexOf(flag);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const repo = option("--repo");
  if (!repo) {
    console.error('Usage: node setup-portal.mjs --repo <path> [--dir <folder>] [--name "<Project>"]');
    process.exit(1);
  }
  const dir = option("--dir") ?? "docs";
  const skillDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  try {
    const { created, replaced, skipped } = setupPortal({ repo, dir, name: option("--name"), skillDir });
    const list = (title, items) => items.length && console.log(`${title}:\n  ${items.join("\n  ")}`);
    list("Created", created);
    list("Replaced", replaced);
    list("Left as they were", skipped);
    if (!existsSync(join(resolve(repo), "package.json")))
      console.log(`\nNo package.json, so no scripts were added. The commands:\n  node ${dir}/site/tools/build.mjs   (build and check)\n  node ${dir}/site/tools/serve.mjs   (serve with notes)`);
  } catch (error) {
    console.error(error instanceof SetupRefused ? `Setup refused: ${error.message}` : error.message);
    process.exit(1);
  }
}
