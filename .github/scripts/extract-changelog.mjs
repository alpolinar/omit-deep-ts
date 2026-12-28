import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SECTION_HEADING_RE = /^##\s/;
const LINK_REF_RE = /^\[[^\]]+\]:\s+https?:\/\//;
const CODE_FENCE_RE = /^(?:```|~~~)/;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function readPackageVersion(cwd) {
  const pkgPath = resolve(cwd, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  if (typeof pkg.version !== "string") {
    throw new Error("package.json is missing a string version field.");
  }
  return pkg.version;
}

function extractSection(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const targetRe = new RegExp(`^## \\[${escapeRegExp(version)}\\](?:\\s|$|\\()`);
  const startIndex = lines.findIndex((line) => targetRe.test(line));

  if (startIndex === -1) {
    return null;
  }

  const sectionLines = [];
  let inCodeFence = false;
  for (let i = startIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (CODE_FENCE_RE.test(line)) {
      inCodeFence = !inCodeFence;
    } else if (!inCodeFence && (SECTION_HEADING_RE.test(line) || LINK_REF_RE.test(line))) {
      break;
    }
    sectionLines.push(line);
  }

  let first = 0;
  while (first < sectionLines.length && sectionLines[first].trim() === "") {
    first++;
  }

  let last = sectionLines.length - 1;
  while (last >= first && sectionLines[last].trim() === "") {
    last--;
  }

  return sectionLines.slice(first, last + 1).join("\n");
}

function main() {
  const cwd = process.cwd();
  const version = process.argv[2] ?? readPackageVersion(cwd);

  if (!SEMVER_RE.test(version)) {
    console.error(`Invalid semver version: "${version}".`);
    process.exit(1);
  }

  const changelogPath = resolve(cwd, "CHANGELOG.md");
  const changelog = readFileSync(changelogPath, "utf8");
  const notes = extractSection(changelog, version);

  if (notes === null) {
    console.error(`CHANGELOG.md is missing a "## [${version}]" section.`);
    process.exit(1);
  }

  if (notes.length === 0) {
    console.error(`CHANGELOG.md section "## [${version}]" is empty.`);
    process.exit(1);
  }

  process.stdout.write(`${notes}\n`);
}

main();
