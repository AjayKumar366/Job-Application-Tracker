const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeGeminiResult } = require("../services/llmEmailParser");

const sampleEnvelope = {
  sourceEmailId: "msg-123",
  subject: "Thank you for applying to Sanofi",
  from: "Sanofi Workday <sanofi@myworkday.com>",
  cleanBody: "Thank you for applying for Full Stack Developer in Hyderabad.",
  appliedDate: new Date("2026-12-20T00:00:00Z"),
  heuristicStatus: "Applied"
};

test("normalizeGeminiResult skips non-application emails", () => {
  const result = normalizeGeminiResult(
    {
      is_job_application: false,
      company_name: null,
      role_title: null,
      status: "Unknown",
      work_mode: "Unknown",
      location: null,
      action_required: null
    },
    sampleEnvelope
  );
  assert.deepEqual(result, { skip: true });
});

test("normalizeGeminiResult maps valid Gemini output into Job fields", () => {
  const result = normalizeGeminiResult(
    {
      is_job_application: true,
      company_name: "Sanofi",
      role_title: "Full Stack Developer",
      status: "OA",
      work_mode: "Hybrid",
      location: "Hyderabad, India",
      action_required: "Complete HackerRank by Dec 30"
    },
    sampleEnvelope
  );

  assert.equal(result.skip, false);
  assert.equal(result.company, "Sanofi");
  assert.equal(result.role, "Full Stack Developer");
  assert.equal(result.status, "OA");
  assert.equal(result.workMode, "Hybrid");
  assert.equal(result.location, "Hyderabad, India");
  assert.match(result.notes, /Next step: Complete HackerRank by Dec 30/);
});

test("normalizeGeminiResult falls back to heuristic status when Gemini returns Unknown", () => {
  const result = normalizeGeminiResult(
    {
      is_job_application: true,
      company_name: "Amazon",
      role_title: null,
      status: "Unknown",
      work_mode: "Unknown",
      location: null,
      action_required: null
    },
    sampleEnvelope
  );

  assert.equal(result.status, "Applied");
  assert.equal(result.role, "Software Engineer");
  assert.equal(result.workMode, "Hybrid");
});