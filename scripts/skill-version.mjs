#!/usr/bin/env node
// Versioning for every skill under skills/<name>/. No dependencies.
//
//   node scripts/skill-version.mjs check                         verify every skill
//   node scripts/skill-version.mjs list                          print each skill's version
//   node scripts/skill-version.mjs bump <skill> <major|minor|patch>
//
// A skill's version lives in SKILL.md frontmatter (metadata.version) and must match
// the newest release heading in its CHANGELOG.md. `bump` moves the "Unreleased"
// notes under a new heading and updates SKILL.md; it never commits or tags.

import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const rootFlag = args.indexOf("--root");
const root = rootFlag >= 0 ? resolve(args.splice(rootFlag, 2)[1]) : resolve(dirname(fileURLToPath(import.meta.url)), "..");
const skillsDir = join(root, "skills");
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

function skills() {
  if (!existsSync(skillsDir)) return [];
  return readdirSync(skillsDir)
    .filter((name) => statSync(join(skillsDir, name)).isDirectory() && existsSync(join(skillsDir, name, "SKILL.md")))
    .sort();
}

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return m ? m[1] : null;
}

function readVersion(skillMd) {
  const fm = frontmatter(skillMd);
  if (fm === null) return { error: "SKILL.md has no YAML frontmatter" };
  const meta = fm.match(/^metadata:[ \t]*\r?\n((?:[ \t]+.*(?:\r?\n|$))*)/m);
  if (!meta) return { error: 'no `metadata:` block; add `metadata:\\n  version: "1.0.0"` to the frontmatter' };
  const v = meta[1].match(/^[ \t]+version:[ \t]*["']?([^"'\r\n]+?)["']?[ \t]*$/m);
  if (!v) return { error: "no `version` under `metadata:`" };
  return { version: v[1] };
}

function latestRelease(changelog) {
  for (const m of changelog.matchAll(/^## \[([^\]]+)\]/gm)) {
    if (m[1].toLowerCase() !== "unreleased") return m[1];
  }
  return null;
}

function checkSkill(name) {
  const dir = join(skillsDir, name);
  const problems = [];
  const { version, error } = readVersion(readFileSync(join(dir, "SKILL.md"), "utf8"));
  if (error) problems.push(error);
  else if (!SEMVER.test(version)) problems.push(`version "${version}" is not MAJOR.MINOR.PATCH`);

  const clPath = join(dir, "CHANGELOG.md");
  if (!existsSync(clPath)) {
    problems.push("missing CHANGELOG.md");
  } else {
    const cl = readFileSync(clPath, "utf8");
    if (!/^## \[Unreleased\]/im.test(cl)) problems.push('CHANGELOG.md has no "## [Unreleased]" section');
    const latest = latestRelease(cl);
    if (!latest) problems.push("CHANGELOG.md has no release heading like ## [1.0.0] - YYYY-MM-DD");
    else if (version && latest !== version) problems.push(`SKILL.md says ${version} but CHANGELOG.md's newest release is ${latest}`);
  }
  return { version, problems };
}

function cmdCheck() {
  const names = skills();
  if (names.length === 0) return fail(`no skills found in ${skillsDir}`);
  let bad = 0;
  for (const name of names) {
    const { version, problems } = checkSkill(name);
    if (problems.length) {
      bad++;
      console.log(`✗ ${name}`);
      for (const p of problems) console.log(`    - ${p}`);
    } else {
      console.log(`✓ ${name}@${version}`);
    }
  }
  if (bad) process.exit(1);
}

function cmdList() {
  for (const name of skills()) {
    const { version, error } = readVersion(readFileSync(join(skillsDir, name, "SKILL.md"), "utf8"));
    console.log(`${name}\t${error ? "(no version)" : version}`);
  }
}

function cmdBump(name, part) {
  if (!name || !["major", "minor", "patch"].includes(part)) return fail("usage: bump <skill> <major|minor|patch>");
  if (!skills().includes(name)) return fail(`no skill named "${name}" in ${skillsDir}`);
  const { version, problems } = checkSkill(name);
  if (problems.length) return fail(`fix these first:\n  - ${problems.join("\n  - ")}`);

  const [maj, min, pat] = version.match(SEMVER).slice(1).map(Number);
  const next = part === "major" ? `${maj + 1}.0.0` : part === "minor" ? `${maj}.${min + 1}.0` : `${maj}.${min}.${pat + 1}`;

  const clPath = join(skillsDir, name, "CHANGELOG.md");
  const cl = readFileSync(clPath, "utf8");
  const unreleased = cl.match(/^## \[Unreleased\][ \t]*\r?\n([\s\S]*?)(?=^## \[|(?![\s\S]))/im);
  if (!unreleased || unreleased[1].trim() === "") {
    return fail('the "## [Unreleased]" section is empty; describe the change there first');
  }
  const date = new Date().toISOString().slice(0, 10);
  writeFileSync(clPath, cl.replace(/^## \[Unreleased\][ \t]*$/im, `## [Unreleased]\n\n## [${next}] - ${date}`));

  const mdPath = join(skillsDir, name, "SKILL.md");
  const md = readFileSync(mdPath, "utf8");
  writeFileSync(mdPath, md.replace(/(^metadata:[ \t]*\r?\n(?:[ \t]+.*\r?\n)*?[ \t]+version:[ \t]*)["']?[^"'\r\n]+["']?/m, `$1"${next}"`));

  console.log(`${name}: ${version} → ${next}`);
  console.log(`Review the diff, commit, then tag the release:  git tag ${name}@${next}`);
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const [command, ...rest] = args;
if (command === "check") cmdCheck();
else if (command === "list") cmdList();
else if (command === "bump") cmdBump(...rest);
else fail("usage: node scripts/skill-version.mjs <check | list | bump <skill> <major|minor|patch>> [--root <repo>]");
