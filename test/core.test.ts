import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzePackageJson, RULES } from "../src/core.js";

test("flags known bloat with replacements", () => {
  const report = analyzePackageJson({
    dependencies: { moment: "^2.29.0", uuid: "^9.0.0", express: "^4.18.0" },
    devDependencies: { rimraf: "^5.0.0" },
  });
  const names = report.findings.map((f) => f.package);
  assert.deepEqual(names, ["moment", "rimraf", "uuid"]);
  assert.equal(report.totalDependencies, 4);
  assert.equal(report.ok, false);
});

test("clean dependency list reports ok", () => {
  const report = analyzePackageJson({ dependencies: { zod: "^3.0.0" } });
  assert.equal(report.ok, true);
  assert.equal(report.findings.length, 0);
});

test("every rule has a replacement and a reason", () => {
  assert.ok(RULES.length >= 20);
  for (const rule of RULES) {
    assert.ok(rule.replacement.length > 0, rule.package);
    assert.ok(rule.reason.length > 20, rule.package);
  }
});

test("scoped packages are not false-flagged", () => {
  const report = analyzePackageJson({ dependencies: { "@types/uuid": "^9.0.0", "@reneturcios/env-doctor": "^1.0.0" } });
  assert.equal(report.findings.length, 0);
});
