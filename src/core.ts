export interface Rule {
  package: string;
  replacement: string;
  kind: "native" | "smaller" | "modern";
  reason: string;
  confidence: "high" | "medium";
}

/**
 * Replacement rules in the spirit of the e18e community programme:
 * ponyfills that outlived native support, and heavy packages with
 * smaller or built-in equivalents. Rules are advisory: dep-replace
 * reports, it never edits your package.json.
 */
export const RULES: Rule[] = [
  { package: "moment", replacement: "dayjs, date-fns, or the Temporal API", kind: "modern", reason: "moment is in maintenance mode and mutates dates; dayjs is ~2kB with the same API shape, and Temporal is now built into runtimes.", confidence: "high" },
  { package: "lodash", replacement: "native Array/Object methods, or lodash-es per-function imports", kind: "native", reason: "Most lodash helpers (map, filter, groupBy, debounce aside) have native equivalents since ES2022; Object.groupBy and Array.prototype.at are built in.", confidence: "medium" },
  { package: "underscore", replacement: "native Array/Object methods", kind: "native", reason: "Underscore's core helpers are native now (map, filter, reduce, groupBy).", confidence: "medium" },
  { package: "chalk", replacement: "picocolors, or node:util styleText (Node 20.12+)", kind: "native", reason: "Node ships util.styleText for terminal colors; picocolors is a fraction of chalk's size with the same job.", confidence: "high" },
  { package: "request", replacement: "global fetch, ky, or undici", kind: "modern", reason: "request has been deprecated since 2020; fetch is built into Node 18+.", confidence: "high" },
  { package: "node-fetch", replacement: "global fetch", kind: "native", reason: "Node 18+ ships a spec-compliant global fetch; the polyfill is dead weight.", confidence: "high" },
  { package: "axios", replacement: "global fetch or ky (if you need interceptors, keep axios)", kind: "modern", reason: "For plain JSON calls, built-in fetch covers it; axios earns its size only with interceptors and progress events.", confidence: "medium" },
  { package: "uuid", replacement: "crypto.randomUUID()", kind: "native", reason: "randomUUID is built into Node and every browser; the uuid package is only needed for non-v4 variants.", confidence: "high" },
  { package: "mkdirp", replacement: "fs.mkdir with { recursive: true }", kind: "native", reason: "Recursive mkdir has been a native fs option since Node 10.12.", confidence: "high" },
  { package: "rimraf", replacement: "fs.rm with { recursive: true, force: true }", kind: "native", reason: "fs.rm covers rimraf's job natively since Node 14.14.", confidence: "high" },
  { package: "glob", replacement: "fs.glob (Node 22+) or tinyglobby", kind: "native", reason: "Node 22 added a built-in glob; tinyglobby covers older runtimes at a fraction of the size.", confidence: "medium" },
  { package: "inherits", replacement: "node:util inherits, or ES classes", kind: "native", reason: "A ponyfill for util.inherits, which has been in Node core all along.", confidence: "high" },
  { package: "object-assign", replacement: "Object.assign or object spread", kind: "native", reason: "Object.assign is ES2015; spread covers the rest.", confidence: "high" },
  { package: "array-includes", replacement: "Array.prototype.includes", kind: "native", reason: "includes is ES2016 and universally supported.", confidence: "high" },
  { package: "string.prototype.trim", replacement: "String.prototype.trim", kind: "native", reason: "trim is ES5.1; the standalone package is a ponyfill fossil.", confidence: "high" },
  { package: "es6-promise", replacement: "global Promise", kind: "native", reason: "Promises are native in every supported runtime.", confidence: "high" },
  { package: "core-js", replacement: "target a modern baseline and drop the polyfill bundle (keep only if you truly support legacy browsers)", kind: "native", reason: "If your baseline is Node 20+ or evergreen browsers, most of core-js polyfills code that already exists.", confidence: "medium" },
  { package: "left-pad", replacement: "String.prototype.padStart", kind: "native", reason: "padStart is ES2017. Yes, this one is real; it still happens.", confidence: "high" },
  { package: "isarray", replacement: "Array.isArray", kind: "native", reason: "Array.isArray has existed since ES5.", confidence: "high" },
  { package: "querystring", replacement: "URLSearchParams", kind: "native", reason: "The legacy querystring module is deprecated in favour of the WHATWG URL API.", confidence: "high" },
  { package: "punycode", replacement: "the built-in node:punycode is deprecated; use url.domainToASCII or a maintained userland build only if you need raw punycode", kind: "modern", reason: "Node deprecated its internal copy; most users only need URL parsing, which is native.", confidence: "medium" },
  { package: "safe-buffer", replacement: "Buffer.from / Buffer.alloc", kind: "native", reason: "safe-buffer existed for a Node 5-era Buffer constructor issue; modern Buffer methods are safe by default.", confidence: "high" },
  { package: "readable-stream", replacement: "node:stream (unless you need cross-runtime streams)", kind: "native", reason: "A userland mirror of Node's streams; in Node itself it is pure overhead.", confidence: "medium" },
  { package: "debug", replacement: "node:util debuglog (for simple namespaced logging)", kind: "native", reason: "util.debuglog covers the namespaced-debug pattern with zero dependencies; keep debug if you rely on its ecosystem conventions.", confidence: "medium" },
];

export interface Finding {
  package: string;
  versionRange: string;
  section: string;
  replacement: string;
  kind: Rule["kind"];
  reason: string;
  confidence: Rule["confidence"];
}

export interface Report {
  findings: Finding[];
  totalDependencies: number;
  ok: boolean;
}

export function analyzePackageJson(pkg: Record<string, unknown>): Report {
  const findings: Finding[] = [];
  let total = 0;
  const byName = new Map(RULES.map((r) => [r.package, r]));
  for (const section of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"]) {
    const deps = pkg[section] as Record<string, string> | undefined;
    if (!deps) continue;
    for (const [name, range] of Object.entries(deps)) {
      total++;
      const rule = byName.get(name);
      if (rule) {
        findings.push({
          package: name,
          versionRange: range,
          section,
          replacement: rule.replacement,
          kind: rule.kind,
          reason: rule.reason,
          confidence: rule.confidence,
        });
      }
    }
  }
  findings.sort((a, b) => a.package.localeCompare(b.package));
  return { findings, totalDependencies: total, ok: findings.length === 0 };
}

export function formatReport(report: Report, source: string): string {
  const lines: string[] = [];
  lines.push(`dep-replace: ${source}`);
  lines.push(`  ${report.totalDependencies} dependencies scanned, ${report.findings.length} with a known lighter replacement.`);
  if (report.findings.length === 0) {
    lines.push("  OK: nothing to replace. Your dependency list is already lean.");
    return lines.join("\n");
  }
  for (const f of report.findings) {
    lines.push(`  ${f.package} (${f.section}, ${f.versionRange}) [${f.kind}, ${f.confidence} confidence]`);
    lines.push(`    -> ${f.replacement}`);
    lines.push(`    ${f.reason}`);
  }
  lines.push("  Advisory only: dep-replace never edits your package.json. Swap one at a time and run your tests.");
  return lines.join("\n");
}
