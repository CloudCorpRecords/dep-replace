#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { analyzePackageJson, formatReport } from "./core.js";

const VERSION = "1.0.0";

function usage(): string {
  return [
    `dep-replace ${VERSION}`,
    "",
    "Scan a project's dependencies for known lighter replacements (e18e-style).",
    "",
    "Usage:",
    "  dep-replace [dir] [--json] [--strict]",
    "",
    "Options:",
    "  --json     Print the full report as JSON (for agents and CI).",
    "  --strict   Exit 1 when any replacement is found.",
    "  --version  Print the version.",
    "  --help     Print this help.",
    "",
    "Exit codes: 0 = done (or clean with --strict), 1 = findings with --strict, 2 = usage error.",
  ].join("\n");
}

function main(argv: string[]): number {
  const args = argv.slice(2);
  if (args.includes("--version") || args.includes("-v")) {
    console.log(VERSION);
    return 0;
  }
  if (args.includes("--help") || args.includes("-h")) {
    console.log(usage());
    return 0;
  }
  const positional = args.filter((a) => !a.startsWith("-"));
  if (positional.length > 1) {
    console.error(usage());
    return 2;
  }
  const dir = resolve(positional[0] ?? ".");
  const pkgPath = join(dir, "package.json");
  if (!existsSync(pkgPath)) {
    console.error(`no package.json found at ${pkgPath}`);
    return 2;
  }
  let pkg: Record<string, unknown>;
  try {
    pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  } catch (err) {
    console.error(`package.json is not valid JSON: ${(err as Error).message}`);
    return 2;
  }
  const report = analyzePackageJson(pkg);
  if (args.includes("--json")) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatReport(report, pkgPath));
  }
  if (args.includes("--strict") && report.findings.length > 0) return 1;
  return 0;
}

process.exit(main(process.argv));
