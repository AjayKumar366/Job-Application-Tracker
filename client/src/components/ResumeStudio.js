import { useState, useEffect, useCallback } from "react";
import api from "../api/client";

function ResumeStudio({ jobs = [] }) {
  const [resumes, setResumes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [editor, setEditor] = useState({ title: "", targetRole: "", rawText: "" });
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadRole, setUploadRole] = useState("");
  const [selectedJobId, setSelectedJobId] = useState("");
  const [jdText, setJdText] = useState("");
  const [atsResult, setAtsResult] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const loadResumes = useCallback(async () => {
    try {
      const res = await api.get("/resumes");
      setResumes(res.data);
      if (res.data.length > 0 && !selectedId) {
        const first = res.data[0];
        setSelectedId(first._id);
        setEditor({
          title: first.title,
          targetRole: first.targetRole || "",
          rawText: first.rawText
        });
      }
    } catch (err) {
      setError("Failed to load resumes: " + (err.response?.data?.message || err.message));
    }
  }, [selectedId]);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  const selectResume = (resume) => {
    setSelectedId(resume._id);
    setEditor({
      title: resume.title,
      targetRole: resume.targetRole || "",
      rawText: resume.rawText
    });
    setAtsResult(null);
    setStatusMsg("");
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setStatusMsg("");
    setIsBusy(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (uploadTitle.trim()) formData.append("title", uploadTitle.trim());
      if (uploadRole.trim()) formData.append("targetRole", uploadRole.trim());

      const res = await api.post("/resumes", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setResumes((prev) => [res.data, ...prev]);
      selectResume(res.data);
      setUploadTitle("");
      setUploadRole("");
      setStatusMsg(`Parsed "${res.data.title}" (${res.data.skills.length} skills detected).`);
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed");
    } finally {
      setIsBusy(false);
      e.target.value = "";
    }
  };

  const handleCreateBlank = async () => {
    setError("");
    setIsBusy(true);
    try {
      const res = await api.post("/resumes", {
        title: uploadTitle.trim() || `Resume v${resumes.length + 1}`,
        targetRole: uploadRole.trim() || "Software Engineer",
        rawText: "SUMMARY\nFull-stack software engineer...\n\nSKILLS\nJavaScript, React, Node.js, MongoDB, Docker, AWS\n\nEXPERIENCE\n- Built ...\n\nPROJECTS\n- ...\n\nEDUCATION\n..."
      });
      setResumes((prev) => [res.data, ...prev]);
      selectResume(res.data);
      setUploadTitle("");
      setUploadRole("");
      setStatusMsg("Created new resume draft.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create draft");
    } finally {
      setIsBusy(false);
    }
  };

  const handleSave = async () => {
    if (!selectedId) return;
    setError("");
    setStatusMsg("");
    setIsBusy(true);

    try {
      const res = await api.put(`/resumes/${selectedId}`, editor);
      setResumes((prev) => prev.map((r) => (r._id === selectedId ? res.data : r)));
      setStatusMsg("Saved changes and updated extracted skills.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save resume");
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this saved resume?")) return;
    setError("");
    try {
      await api.delete(`/resumes/${id}`);
      const remaining = resumes.filter((r) => r._id !== id);
      setResumes(remaining);
      if (selectedId === id) {
        if (remaining.length > 0) {
          selectResume(remaining[0]);
        } else {
          setSelectedId(null);
          setEditor({ title: "", targetRole: "", rawText: "" });
          setAtsResult(null);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete resume");
    }
  };

  const handleSelectTrackedJob = (jobId) => {
  setSelectedJobId(jobId);
  const picked = jobs.find((j) => j._id === jobId);
  if (!picked) return;

  const isGmailNote = /^auto-imported from gmail/i.test((picked.notes || "").trim());
  const usableJd = (picked.jobDescription || (!isGmailNote ? picked.notes : "") || "").trim();

  if (usableJd) {
    setJdText(usableJd);
    setStatusMsg("");
  } else {
    setJdText("");
    setStatusMsg(
      `${picked.company} (${picked.role}) was synced from Gmail and has no saved JD yet — paste the job description below to run ATS match.`
    );
  }
};

  const runAtsCheck = async () => {
    if (!editor.rawText.trim() || !jdText.trim()) {
      setError("Select or create a resume and paste a job description first.");
      return;
    }
    setError("");
    setIsBusy(true);
    try {
      const res = await api.post("/resumes/analyze", {
        resumeText: editor.rawText,
        jobDescription: jdText
      });
      setAtsResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "ATS analysis failed");
    } finally {
      setIsBusy(false);
    }
  };

  const printResume = () => {
    const win = window.open("", "_blank");
    if (!win) return;
    const escaped = editor.rawText
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    win.document.write(`
      <html>
        <head>
          <title>${editor.title || "Resume"}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.5; max-width: 800px; margin: 32px auto; color: #111; white-space: pre-wrap; font-size: 13px; }
          </style>
        </head>
        <body>${escaped}</body>
      </html>
    `);
    win.document.close();
    win.print();
  };

  const selectedResume = resumes.find((r) => r._id === selectedId);

  return (
    <div className="resume-studio">
      {error && <p className="form-error">{error}</p>}
      {statusMsg && <p className="status-banner">{statusMsg}</p>}

      <div className="resume-layout">
        {/* Left: Vault & Upload */}
        <section className="panel resume-vault">
          <div className="panel-header">
            <div>
              <p>Resume Vault</p>
              <h2>Saved versions ({resumes.length})</h2>
            </div>
          </div>

          <div className="job-form">
            <label>
              Version name
              <input
                placeholder="e.g. FullStack_v3"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
              />
            </label>
            <label>
              Target role
              <input
                placeholder="e.g. Backend / DevOps"
                value={uploadRole}
                onChange={(e) => setUploadRole(e.target.value)}
              />
            </label>

            <label className="upload-dropzone">
              <span>{isBusy ? "Parsing..." : "Upload PDF or TXT"}</span>
              <input
                type="file"
                accept=".pdf,.txt"
                disabled={isBusy}
                onChange={handleFileUpload}
              />
            </label>

            <button
              type="button"
              className="ghost-btn full-width"
              disabled={isBusy}
              onClick={handleCreateBlank}
            >
              + New blank draft
            </button>
          </div>

          <div className="vault-list">
            {resumes.length === 0 && (
              <p className="muted-copy">Upload a PDF resume or start a blank draft.</p>
            )}
            {resumes.map((r) => (
              <div
                key={r._id}
                className={`vault-item ${r._id === selectedId ? "active" : ""}`}
                onClick={() => selectResume(r)}
              >
                <div>
                  <strong>{r.title}</strong>
                  <span>{r.targetRole || r.fileName || "Draft"} • {r.skills.length} skills</span>
                </div>
                <button
                  type="button"
                  className="vault-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(r._id);
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Center/Right: Editor + ATS Matcher */}
        <div className="resume-workspace">
          <section className="panel">
            <div className="panel-header">
              <div>
                <p>Live Editor</p>
                <h2>{selectedResume ? selectedResume.title : "Select or upload a resume"}</h2>
              </div>
              {selectedResume && (
                <div className="nav-actions">
                  <button type="button" className="ghost-btn" onClick={printResume}>
                    Print / PDF
                  </button>
                  <button
                    type="button"
                    className="primary-inline-btn"
                    disabled={isBusy}
                    onClick={handleSave}
                  >
                    Save Version
                  </button>
                </div>
              )}
            </div>

            {selectedResume ? (
              <div className="job-form">
                <div className="form-row">
                  <label>
                    Resume title
                    <input
                      value={editor.title}
                      onChange={(e) => setEditor({ ...editor, title: e.target.value })}
                    />
                  </label>
                  <label>
                    Target role
                    <input
                      value={editor.targetRole}
                      onChange={(e) => setEditor({ ...editor, targetRole: e.target.value })}
                    />
                  </label>
                </div>

                {selectedResume.skills?.length > 0 && (
                  <div className="job-meta">
                    {selectedResume.skills.map((skill) => (
                      <span className="meta-pill" key={skill}>{skill}</span>
                    ))}
                  </div>
                )}

                <label>
                  Parsed resume content
                  <textarea
                    className="resume-textarea"
                    value={editor.rawText}
                    onChange={(e) => setEditor({ ...editor, rawText: e.target.value })}
                  />
                </label>
              </div>
            ) : (
              <div className="empty-state">
                <h3>No resume selected</h3>
                <p>Upload a PDF/TXT on the left to extract its text and run ATS keyword checks.</p>
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <p>ATS Keyword Matcher</p>
                <h2>Compare against a job description</h2>
              </div>
            </div>

            <div className="job-form">
              <label>
                Load from your tracked jobs (optional)
                <select
                  value={selectedJobId}
                  onChange={(e) => handleSelectTrackedJob(e.target.value)}
                >
                  <option value="">-- Paste a JD manually below --</option>
                  {jobs.map((j) => (
                    <option key={j._id} value={j._id}>
                      {j.company} — {j.role}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Job description
                <textarea
                  placeholder="Paste the job description here to see matched and missing ATS keywords..."
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                />
              </label>

              <button type="button" disabled={isBusy} onClick={runAtsCheck}>
                {isBusy ? "Analyzing..." : "Run ATS Match"}
              </button>
            </div>

            {atsResult && (
              <div className="ats-results">
                <div className="ats-score-header">
                  <div>
                    <span className="ats-label">ATS Match Score</span>
                    <strong className="ats-score-value">{atsResult.score}%</strong>
                  </div>
                  <span className="meta-pill">
                    {atsResult.matched.length} / {atsResult.totalKeywords} {atsResult.mode} matched
                  </span>
                </div>

                <div className="funnel-track">
                  <div
                    className={`funnel-fill ${
                      atsResult.score >= 70 ? "offer" : atsResult.score >= 45 ? "interview" : "rejected"
                    }`}
                    style={{ width: `${atsResult.score}%` }}
                  />
                </div>

                <div className="ats-columns">
                  <div>
                    <h4>Matched ({atsResult.matched.length})</h4>
                    <div className="job-meta">
                      {atsResult.matched.length === 0 && <span className="muted-copy">None yet</span>}
                      {atsResult.matched.map((kw) => (
                        <span className="status offer" key={kw}>{kw}</span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4>Missing ({atsResult.missing.length})</h4>
                    <div className="job-meta">
                      {atsResult.missing.length === 0 && <span className="muted-copy">No missing keywords</span>}
                      {atsResult.missing.map((kw) => (
                        <span className="status rejected" key={kw}>{kw}</span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="ats-checks">
                  <h4>Resume Health Checks</h4>
                  {atsResult.checks.map((c) => (
                    <div className="ats-check-row" key={c.label}>
                      <span className={c.passed ? "check-pass" : "check-warn"}>
                        {c.passed ? "✓" : "!"}
                      </span>
                      <div>
                        <strong>{c.label}</strong>
                        {!c.passed && <p>{c.tip}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default ResumeStudio;