/*
 * What the docs portal (<docs>/index.html) reads, built from the Markdown:
 * the settings in portal.json, every doc, plus the notes history kept in
 * .visualizer-history/. Used by build.mjs (writes <docs>/site/data/docs.js)
 * and serve.mjs (serves it fresh).
 *
 * A <script src> works from file://, where fetch() of a .md file doesn't,
 * which is why the bundle is a script and not JSON: the portal still opens
 * with a double-click.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, posix, relative, resolve, sep } from "node:path";

const toPosix = (p) => p.split(sep).join("/");

function walk(dir, ext, skip = () => false) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return skip(name, full) ? [] : walk(full, ext, skip);
    return name.endsWith(ext) ? [full] : [];
  });
}

/** README first in each folder, then the rest by name (business flows are numbered, so that is their order). */
function byReadingOrder(a, b) {
  const key = (p) => p.replace(/README\.md$/, "\0");
  return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0;
}

/** Lines outside fenced code blocks, with their line numbers. */
function proseLines(text) {
  const out = [];
  let fence = null;
  text.split(/\r?\n/).forEach((line, i) => {
    const m = line.match(/^\s*(```+|~~~+)/);
    if (m) {
      if (!fence) fence = m[1];
      else if (m[1].startsWith(fence[0]) && m[1].length >= fence.length) fence = null;
      return;
    }
    if (!fence) out.push({ line, n: i + 1 });
  });
  return out;
}

/**
 * GitHub's heading id: the heading's text, lower-cased, with everything but
 * letters, digits, spaces, hyphens and underscores removed, and spaces as
 * hyphens. A repeated id gets -1, -2… Keep in step with slug() in index.html.
 */
function headingText(raw) {
  return raw
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[`*]/g, "")
    .trim();
}
function slug(text) {
  return headingText(text).toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
}
function headingIds(text) {
  const seen = new Map();
  const ids = new Set();
  for (const { line } of proseLines(text)) {
    const m = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const base = slug(m[1]);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    ids.add(count ? `${base}-${count}` : base);
  }
  return ids;
}

function sectionOf(path) {
  const parts = path.split("/");
  if (parts.length === 1) return { area: "home", group: "" };
  return { area: parts[0], group: parts.length > 2 ? parts.slice(1, -1).join("/") : "" };
}

/** One doc's actions: one JSON object per line. A line that isn't JSON (a truncated write, a bad hand edit) is skipped. */
export function readHistoryFile(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .flatMap((line) => {
      if (!line.trim()) return [];
      try {
        const action = JSON.parse(line);
        return action && typeof action === "object" && !Array.isArray(action) ? [action] : [];
      } catch {
        return [];
      }
    });
}

/**
 * The portal's settings, from <docsDir>/portal.json. A missing file or field gets its default:
 * the name is the docs folder's parent folder (the project's folder). Invalid JSON is an error
 * that names the file, so the build fails instead of showing the wrong name.
 */
export function readConfig(docsDir) {
  const file = join(docsDir, "portal.json");
  let given = {};
  if (existsSync(file)) {
    try {
      given = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
    } catch (error) {
      throw new Error(`${toPosix(file)} is not valid JSON: ${error.message}`);
    }
    if (!given || typeof given !== "object" || Array.isArray(given))
      throw new Error(`${toPosix(file)} is not valid JSON: expected an object like { "name": "…" }`);
  }
  const text = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);
  const diagrams = Array.isArray(given.home?.diagrams) ? given.home.diagrams.filter((d) => typeof d === "string" && d) : [];
  return {
    name: text(given.name) ?? basename(dirname(resolve(docsDir))),
    tagline: text(given.tagline) ?? "",
    home: { diagrams },
    portalVersion: text(given.portalVersion),
    documentedAt: text(given.documentedAt),
  };
}

/** Folders under the docs folder that hold no docs: the portal's own site/, dependencies, and dot-folders. */
function notDocs(docsDir) {
  const site = join(resolve(docsDir), "site");
  return (name, full) => name.startsWith(".") || name === "node_modules" || full === site;
}

/** Every .md under docsDir (but site/, node_modules/ and dot-folders), the settings, and the history for each doc from historyDir. */
export function bundleDocs(docsDir, historyDir) {
  const config = readConfig(docsDir);
  const files = walk(resolve(docsDir), ".md", notDocs(docsDir))
    .map((full) => toPosix(relative(resolve(docsDir), full)))
    .sort(byReadingOrder);

  const docs = files.map((path) => {
    const text = readFileSync(join(docsDir, path), "utf8").replace(/\r\n/g, "\n");
    const h1 = proseLines(text).find(({ line }) => /^#\s+/.test(line));
    const title = h1 ? headingText(h1.line.replace(/^#\s+/, "")) : posix.basename(path, ".md");
    const diagrams = (text.match(/^```mermaid\s*$/gm) ?? []).length;
    return { path, title, ...sectionOf(path), diagrams, text };
  });

  const history = {};
  for (const file of walk(historyDir, ".md.jsonl")) {
    const doc = toPosix(relative(historyDir, file)).replace(/\.jsonl$/, "");
    const actions = readHistoryFile(file);
    if (actions.length) history[doc] = actions;
  }

  return { generatedAt: new Date().toISOString(), config, folder: basename(resolve(docsDir)), docs, history };
}

/** Docs that have notes but no longer exist (renamed, moved, deleted): their notes stay, shown apart. */
export function orphanedHistory(bundle) {
  const paths = new Set(bundle.docs.map((d) => d.path));
  return Object.keys(bundle.history).filter((path) => !paths.has(path)).sort();
}

/** Every broken relative link in the docs: a missing file, or an #anchor that isn't one of the target's headings. */
export function checkLinks(docs, docsDir) {
  const idsByPath = new Map(docs.map((d) => [d.path, headingIds(d.text)]));
  const broken = [];
  const LINK = /!?\[(?:[^\]\\]|\\.)*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;

  for (const doc of docs) {
    for (const { line, n } of proseLines(doc.text)) {
      const code = line.replace(/`[^`]*`/g, (m) => " ".repeat(m.length)); // links inside inline code aren't links
      for (const m of code.matchAll(LINK)) {
        const href = m[1];
        if (/^[a-z][a-z0-9+.-]*:/i.test(href)) continue; // http:, mailto:, …
        const [rawPath, anchor] = href.split("#");
        const path = decodeURIComponent(rawPath);
        const target = path ? posix.normalize(posix.join(posix.dirname(doc.path), path)) : doc.path;
        const where = `${doc.path}:${n}`;
        if (target.startsWith("../")) {
          // Outside docs/: a source file or the repo's own README.
          if (!existsSync(resolve(docsDir, target))) broken.push(`${where}  ${href}  (no such file)`);
          continue;
        }
        if (idsByPath.has(target)) {
          if (anchor && !idsByPath.get(target).has(decodeURIComponent(anchor)))
            broken.push(`${where}  ${href}  (no heading #${anchor} in ${target})`);
          continue;
        }
        if (!existsSync(join(docsDir, target))) broken.push(`${where}  ${href}  (no such file)`);
      }
    }
  }
  return broken;
}

// ── Diagram checks: the mistakes that make Mermaid fail to draw, or the portal lose a diagram ──

const MARKER = /^<!--\s*diagram:\s*([^\s>]+)\s*-->[ \t]*$/;

/**
 * A flowchart line with its label and edge text emptied, so a word inside a label isn't read as
 * a node id. A shape's opening bracket stays, so `call[…]` still reads as a node with a shape.
 */
function withoutLabels(line) {
  return line
    .replace(/"[^"]*"/g, '""')
    .replace(/--\s+[^>]*?\s+(-->|---)/g, " $1 ")
    .replace(/-\.\s+.*?\s+\.->/g, " -.-> ")
    .replace(/==\s+.*?\s+==>/g, " ==> ")
    .replace(/\|[^|]*\|/g, "")
    .replace(/\[[^\]]*\]/g, "[]")
    .replace(/\([^)]*\)/g, "()")
    .replace(/\{[^}]*\}/g, "{}")
    .replace(/(\w)>[^\]]*\]/g, "$1>]"); // an asymmetric node id>label], not an arrow's >
}

/** Every ```mermaid block in a doc: its name (from the marker before it), the lines it covers, its body. */
function mermaidBlocks(text) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^```mermaid[ \t]*$/.test(lines[i])) continue;
    // The marker sits on the line before the fence, or before one blank line (the portal accepts both).
    let markerLine = i - 1;
    if (markerLine >= 0 && !lines[markerLine].trim() && markerLine - 1 >= 0 && MARKER.test(lines[markerLine - 1])) markerLine--;
    const marker = markerLine >= 0 ? lines[markerLine].match(MARKER) : null;
    const body = [];
    let j = i + 1;
    for (; j < lines.length && !/^```[ \t]*$/.test(lines[j]); j++) body.push({ line: lines[j], n: j + 1 });
    blocks.push({ name: marker?.[1] ?? null, nameAt: marker ? markerLine + 1 : i + 1, fenceAt: i + 1, body });
    i = j;
  }
  return blocks;
}

/**
 * Problems that break a diagram, each "<path>:<line>  <problem>": a block with no
 * <!-- diagram: name --> marker, a name used twice, the reserved node id "call",
 * a ";" in a sequence message, a class used but never declared with classDef.
 */
export function lintDiagrams(docs) {
  const problems = [];
  const names = new Map();
  for (const doc of docs) {
    for (const block of mermaidBlocks(doc.text)) {
      const at = (n, problem) => problems.push(`${doc.path}:${n}  ${problem}`);
      if (!block.name) at(block.fenceAt, "no <!-- diagram: name --> marker before this mermaid block");
      else if (names.has(block.name)) at(block.nameAt, `diagram name "${block.name}" is used twice (first at ${names.get(block.name)})`);
      else names.set(block.name, `${doc.path}:${block.nameAt}`);

      const lines = block.body.filter(({ line }) => line.trim() && !/^\s*%%/.test(line));
      const kind = lines[0]?.line.trim().split(/\s+/)[0] ?? "";

      if (kind === "sequenceDiagram") {
        for (const { line, n } of lines.slice(1)) {
          const colon = line.indexOf(":");
          if (colon >= 0 && line.slice(colon + 1).replace(/#\w+;/g, "").includes(";"))
            at(n, '";" in a sequence message (Mermaid reads it as the end of the line; use a comma or #59;)');
        }
      }

      if (kind === "flowchart" || kind === "graph") {
        const declared = new Set();
        const used = [];
        for (const { line, n } of lines.slice(1)) {
          const def = line.match(/^\s*classDef\s+([\w-]+(?:\s*,\s*[\w-]+)*)/);
          if (def) {
            def[1].split(",").forEach((c) => declared.add(c.trim()));
            continue;
          }
          const apply = line.match(/^\s*class\s+\S+\s+([\w-]+)\s*;?\s*$/);
          if (apply) {
            used.push({ name: apply[1], n });
            continue;
          }
          if (/^\s*(click|style|linkStyle)\b/.test(line)) continue;
          const bare = withoutLabels(line);
          for (const m of bare.matchAll(/:::([\w-]+)/g)) used.push({ name: m[1], n });
          // Mermaid rejects "call" as a bare node id (followed by a space, &, ; or the end), not call[…] or call(…).
          if (/(^|[^\w-])call(?=\s|$|;|&)/.test(bare.replace(/:::[\w-]+/g, "")))
            at(n, 'reserved node id "call" (Mermaid reads it as a keyword; rename the node)');
        }
        const reported = new Set();
        for (const { name, n } of used) {
          if (declared.has(name) || name === "default" || reported.has(name)) continue;
          reported.add(name);
          at(n, `class "${name}" is not declared (add a classDef ${name} line)`);
        }
      }
    }
  }
  return problems;
}

/** The bundle as the script the portal loads. `<` is escaped so no doc text can close the script tag early. */
export function bundleScript(bundle) {
  return (
    "/* Generated by site/tools/build.mjs (or served by serve.mjs). Do not edit: edit the .md files. */\n" +
    `window.DOCS_PORTAL = ${JSON.stringify(bundle).replace(/</g, "\\u003c")};\n`
  );
}

export function writeBundle(bundle, outFile) {
  writeFileSync(outFile, bundleScript(bundle));
}
