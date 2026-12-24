const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeAtsMatch } = require("../utils/atsAnalyzer");

test("atsAnalyzer scores matched and missing technical skills", () => {
  const resume = "Full-stack engineer skilled in JavaScript, React, Node.js, Express, MongoDB, and Docker.";
  const jd = "Looking for a developer with React, Node.js, Docker, Kubernetes, and PostgreSQL experience.";

  const result = analyzeAtsMatch(resume, jd);
  const matched = result.matched.map((s) => s.toLowerCase());
  const missing = result.missing.map((s) => s.toLowerCase());

  assert.ok(result.score > 0 && result.score < 100);
  assert.ok(matched.some((s) => s.includes("react")));
  assert.ok(matched.some((s) => s.includes("docker")));
  assert.ok(missing.some((s) => s.includes("kubernetes") || s.includes("postgresql")));
});

test("atsAnalyzer ignores Gmail auto-import metadata headers", () => {
  const resume = "Software Engineer with React, Node.js, and AWS.";
  const gmailNote = [
    "Auto-imported from Gmail",
    "Subject: Thank you for applying to Amazon",
    "From: Amazon Jobs <noreply@mail.amazon.jobs>"
  ].join("\n");

  const result = analyzeAtsMatch(resume, gmailNote);
  assert.equal(result.score, 0);
  assert.deepEqual(result.missing, []);
});