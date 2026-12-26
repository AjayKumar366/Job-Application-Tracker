import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import "./Dashboard.css";
import ResumeStudio from "../components/ResumeStudio";

const STATUSES = [
  "Wishlist",
  "Applied",
  "OA",
  "Interview",
  "Offer",
  "Rejected",
];
const WORK_MODES = ["Remote", "Hybrid", "Onsite"];

const EMPTY_FORM = {
  company: "",
  role: "",
  status: "Applied",
  workMode: "Hybrid",
  location: "",
  salary: "",
  jobUrl: "",
  resumeVersion: "",
  referral: "",
  appliedDate: new Date().toISOString().split("T")[0],
  interviewDate: "",
  followUpDate: "",
  jobDescription: "",
  notes: "",
};

const toDateInput = (val) =>
  val ? new Date(val).toISOString().split("T")[0] : "";

const normalizePayload = (data) => ({
  ...data,
  appliedDate: data.appliedDate || new Date().toISOString(),
  interviewDate: data.interviewDate || null,
  followUpDate: data.followUpDate || null,
});

const isOverdueFollowUp = (job) => {
  if (job.status === "Rejected" || job.status === "Offer") return false;
  const now = new Date();
  if (job.followUpDate) return new Date(job.followUpDate) < now;
  if (job.status === "Applied") {
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return new Date(job.appliedDate) < sevenDaysAgo;
  }
  return false;
};

const formatSyncTime = (dateVal) => {
  if (!dateVal) return "Not synced yet";
  const mins = Math.floor((Date.now() - new Date(dateVal).getTime()) / 60000);
  if (mins < 1) return "Synced just now";
  if (mins < 60) return `Synced ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Synced ${hrs}h ago`;
  return `Synced ${new Date(dateVal).toLocaleDateString()}`;
};

const isUpcomingInterview = (job) =>
  Boolean(job.interviewDate && new Date(job.interviewDate) >= new Date());

function Dashboard({ darkMode, setDarkMode }) {
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [selectedJobIds, setSelectedJobIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState("applications");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [workModeFilter, setWorkModeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingJob, setEditingJob] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [draggedJobId, setDraggedJobId] = useState(null);
  const [gmailStatus, setGmailStatus] = useState({
    connected: false,
    email: "",
    lastSyncedAt: null,
  });
  const [isSyncingGmail, setIsSyncingGmail] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const navigate = useNavigate();
  const [savedResumes, setSavedResumes] = useState([]);
  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem("applicationsViewMode") || "list",
  );

  useEffect(() => {
    localStorage.setItem("applicationsViewMode", viewMode);
  }, [viewMode]);

  const allVisibleSelected =
    jobs.length > 0 && jobs.every((j) => selectedJobIds.includes(j._id));

  useEffect(() => {
    const visibleIds = new Set(jobs.map((j) => j._id));
    setSelectedJobIds((prev) => prev.filter((id) => visibleIds.has(id)));
  }, [jobs]);

  useEffect(() => {
    if (activeTab !== "applications") {
      setSelectedJobIds([]);
    }
  }, [activeTab]);

  const fetchDashboardData = useCallback(async () => {
    setError("");
    try {
      const isListView = activeTab === "applications";
      const [jobsRes, statsRes] = await Promise.all([
        api.get("/jobs", {
          params: isListView
            ? {
                q: search || undefined,
                status: statusFilter,
                workMode: workModeFilter,
                sort: sortBy,
              }
            : { sort: "newest" },
        }),
        api.get("/jobs/stats"),
      ]);
      setJobs(jobsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      setError(
        "Failed to load data: " + (err.response?.data?.message || err.message),
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, search, statusFilter, workModeFilter, sortBy]);

  useEffect(() => {
    api
      .get("/auth/me")
      .then((res) => setUser(res.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          navigate("/Login", { replace: true });
        }
      });
  }, [navigate]);

  useEffect(() => {
    api
      .get("/resumes")
      .then((res) => setSavedResumes(res.data))
      .catch(() => {});
  }, [activeTab]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDashboardData();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchDashboardData]);

  useEffect(() => {
    api
      .get("/gmail/status")
      .then((res) => setGmailStatus(res.data))
      .catch(() => {});

    const params = new URLSearchParams(window.location.search);
    if (params.get("gmail") === "connected") {
      setSyncMessage(
        "Gmail connected. Click sync to import your recent applications.",
      );
      window.history.replaceState({}, "", "/Dashboard");
    } else if (params.get("gmail") === "error") {
      setError(
        "Could not connect Gmail. Check your OAuth configuration and try again.",
      );
      window.history.replaceState({}, "", "/Dashboard");
    }
  }, []);

  useEffect(() => {
    if (!syncMessage) return;
    const timer = setTimeout(() => setSyncMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [syncMessage]);

  const connectGmail = async () => {
    setError("");
    try {
      const res = await api.get("/gmail/auth-url");
      window.location.href = res.data.url;
    } catch (err) {
      setError(
        "Failed to start Gmail connection: " +
          (err.response?.data?.message || err.message),
      );
    }
  };

  const syncGmail = async () => {
    setError("");
    setSyncMessage("");
    setIsSyncingGmail(true);
    try {
      const res = await api.post("/gmail/sync", { days: 30 });
      setGmailStatus((prev) => ({
        ...prev,
        lastSyncedAt: res.data.lastSyncedAt,
      }));
      setSyncMessage(
        `Gmail sync complete: ${res.data.created} added, ${res.data.updated} updated (${res.data.aiParsed ?? 0} AI-parsed, ${res.data.scanned} scanned).`,
      );
      fetchDashboardData();
    } catch (err) {
      setError(
        "Gmail sync failed: " + (err.response?.data?.message || err.message),
      );
    } finally {
      setIsSyncingGmail(false);
    }
  };

  const disconnectGmail = async () => {
    if (
      !window.confirm(
        "Disconnect Gmail auto-sync? Existing imported jobs will stay in your tracker.",
      )
    )
      return;
    setError("");
    try {
      await api.delete("/gmail/disconnect");
      setGmailStatus({ connected: false, email: "", lastSyncedAt: null });
      setSyncMessage("Gmail disconnected.");
    } catch (err) {
      setError(
        "Failed to disconnect Gmail: " +
          (err.response?.data?.message || err.message),
      );
    }
  };

  const createJob = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/jobs", normalizePayload(form));
      setForm({
        ...EMPTY_FORM,
        appliedDate: new Date().toISOString().split("T")[0],
      });
      setShowAddModal(false);
      fetchDashboardData();
    } catch (err) {
      setError(
        "Failed to create job: " + (err.response?.data?.message || err.message),
      );
    }
  };

  const updateJob = async (id, updatedData) => {
    setError("");
    const previousJobs = jobs;
    setJobs((prev) =>
      prev.map((j) => (j._id === id ? { ...j, ...updatedData } : j)),
    );

    try {
      await api.put(`/jobs/${id}`, updatedData);
      fetchDashboardData();
    } catch (err) {
      setJobs(previousJobs);
      setError(
        "Failed to update job: " + (err.response?.data?.message || err.message),
      );
    }
  };

  const saveEditedJob = async (e) => {
    e.preventDefault();
    if (!editingJob) return;
    await updateJob(editingJob._id, normalizePayload(editingJob));
    setEditingJob(null);
  };

  const deleteJob = async (id) => {
    if (!window.confirm("Delete this application?")) return;
    setError("");
    try {
      await api.delete(`/jobs/${id}`);
      if (editingJob?._id === id) setEditingJob(null);
      fetchDashboardData();
    } catch (err) {
      setError(
        "Failed to delete job: " + (err.response?.data?.message || err.message),
      );
    }
  };

  const toggleSelectJob = (jobId) => {
    setSelectedJobIds((prev) =>
      prev.includes(jobId)
        ? prev.filter((id) => id !== jobId)
        : [...prev, jobId],
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedJobIds([]);
    } else {
      setSelectedJobIds(jobs.map((j) => j._id));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedJobIds.length === 0 || bulkDeleting) return;

    const count = selectedJobIds.length;
    if (
      !window.confirm(
        `Delete ${count} selected application${count > 1 ? "s" : ""}? This cannot be undone.`,
      )
    ) {
      return;
    }

    setBulkDeleting(true);
    try {
      await api.post("/jobs/bulk-delete", { ids: selectedJobIds });
      const deletedSet = new Set(selectedJobIds);
      setJobs((prev) => prev.filter((job) => !deletedSet.has(job._id)));
      if (editingJob && deletedSet.has(editingJob._id)) {
        setEditingJob(null);
      }
      setSelectedJobIds([]);
      fetchDashboardData();
    } catch (err) {
      console.error("Bulk delete failed:", err);
      setError(
        err.response?.data?.message ||
          "Failed to delete selected applications.",
      );
    } finally {
      setBulkDeleting(false);
    }
  };

  const exportCsv = async () => {
    try {
      const res = await api.get("/jobs/export", { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "job-applications.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        "Failed to export CSV: " + (err.response?.data?.message || err.message),
      );
    }
  };

  const openEditModal = (job) => {
    setEditingJob({
      ...EMPTY_FORM,
      ...job,
      appliedDate: toDateInput(job.appliedDate),
      interviewDate: toDateInput(job.interviewDate),
      followUpDate: toDateInput(job.followUpDate),
    });
  };

  const handleDropOnStatus = (targetStatus) => {
    if (!draggedJobId) return;
    const job = jobs.find((j) => j._id === draggedJobId);
    setDraggedJobId(null);
    if (job && job.status !== targetStatus) {
      updateJob(job._id, { status: targetStatus });
    }
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore network errors on logout
    } finally {
      localStorage.removeItem("token"); // cleans up any pre-migration token
      navigate("/Login");
    }
  };

  const kpiCards = [
    {
      label: "Total Applications",
      value: stats?.total ?? jobs.length,
      className: "applied",
    },
    {
      label: "Response Rate",
      value: `${stats?.responseRate ?? 0}%`,
      className: "interview",
    },
    {
      label: "Interview Rate",
      value: `${stats?.interviewRate ?? 0}%`,
      className: "offer",
    },
    {
      label: "Needs Follow-Up",
      value: stats?.overdueFollowUps ?? 0,
      className: "rejected",
    },
  ];

  const upcomingList = jobs
    .filter(isUpcomingInterview)
    .sort((a, b) => new Date(a.interviewDate) - new Date(b.interviewDate));

  const followUpList = jobs.filter(isOverdueFollowUp);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">JT</span>
          <div>
            <h2>Job Tracker</h2>
            <p>{user?.name || "Career workspace"}</p>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Dashboard sections">
          <button
            type="button"
            className={activeTab === "applications" ? "active" : ""}
            onClick={() => setActiveTab("applications")}
          >
            Applications
          </button>
          <button
            type="button"
            className={activeTab === "kanban" ? "active" : ""}
            onClick={() => setActiveTab("kanban")}
          >
            Kanban Board
          </button>
          <button
            type="button"
            className={activeTab === "analytics" ? "active" : ""}
            onClick={() => setActiveTab("analytics")}
          >
            Analytics
          </button>

          <button
            type="button"
            className={activeTab === "resumes" ? "active" : ""}
            onClick={() => setActiveTab("resumes")}
          >
            Resumes & ATS
          </button>
        </nav>

        <div className="sidebar-footer">
          {gmailStatus.connected && (
            <div className="sidebar-gmail">
              <div className="sidebar-gmail-top">
                <span className="gmail-dot" />
                <strong>Gmail Connected</strong>
              </div>
              <span className="sidebar-gmail-email">{gmailStatus.email}</span>
              <span className="sidebar-gmail-time">
                {formatSyncTime(gmailStatus.lastSyncedAt)}
              </span>
              <button
                type="button"
                className="disconnect-link"
                onClick={disconnectGmail}
              >
                Disconnect
              </button>
            </div>
          )}
          <div className="sidebar-note">
            <strong>{stats?.upcomingInterviews ?? 0}</strong>
            <span>Upcoming interviews scheduled</span>
          </div>
          <button
            type="button"
            className="logout-btn sidebar-logout"
            onClick={logout}
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="navbar">
          <div>
            <p>{user?.email || "Overview"}</p>
            <h1>
              {activeTab === "applications" && "Applications"}
              {activeTab === "kanban" && "Pipeline Board"}
              {activeTab === "analytics" && "Search Analytics"}
              {activeTab === "resumes" && "Resume & ATS Studio"}
            </h1>
          </div>
          <div className="nav-actions">
            <button
              type="button"
              className="primary-inline-btn"
              onClick={() => setShowAddModal(true)}
            >
              + Add Job
            </button>
            <button className="ghost-btn" onClick={exportCsv}>
              Export CSV
            </button>
            {gmailStatus.connected ? (
              <button
                type="button"
                className="ghost-btn"
                disabled={isSyncingGmail}
                onClick={syncGmail}
                title={`Connected as ${gmailStatus.email}`}
              >
                {isSyncingGmail ? "Syncing..." : "Sync Gmail"}
              </button>
            ) : (
              <button
                type="button"
                className="ghost-btn"
                onClick={connectGmail}
              >
                Connect Gmail
              </button>
            )}

            <button
              className="ghost-btn"
              onClick={() => setDarkMode((prev) => !prev)}
            >
              {darkMode ? "Light mode" : "Dark mode"}
            </button>
          </div>
        </header>

        <section className="stats" aria-label="Application KPI summary">
          {kpiCards.map((stat) => (
            <div className={`card ${stat.className}`} key={stat.label}>
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
          ))}
        </section>

        {error && <p className="form-error">{error}</p>}
        {syncMessage && <p className="status-banner">{syncMessage}</p>}
        {activeTab === "applications" && selectedJobIds.length > 0 && (
          <div className="bulk-action-bar">
            <span>
              <strong>{selectedJobIds.length}</strong> selected
            </span>
            <div className="bulk-action-buttons">
              <button
                type="button"
                className="ghost-btn"
                onClick={toggleSelectAllVisible}
                disabled={bulkDeleting}
              >
                {allVisibleSelected
                  ? "Deselect all"
                  : `Select all (${jobs.length})`}
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setSelectedJobIds([])}
                disabled={bulkDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="table-btn danger bulk-delete-btn"
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
              >
                {bulkDeleting
                  ? "Deleting..."
                  : `Delete (${selectedJobIds.length})`}
              </button>
            </div>
          </div>
        )}

        {activeTab === "applications" && (
          <section className="panel list-panel">
            <div className="panel-header list-header">
              <div className="list-header-top">
                <div>
                  <p>Applications</p>
                  <h2>{jobs.length} visible</h2>
                </div>

                <div
                  className="view-toggle"
                  role="group"
                  aria-label="Switch applications view"
                >
                  <button
                    type="button"
                    className={viewMode === "list" ? "active" : ""}
                    onClick={() => setViewMode("list")}
                    title="List view"
                  >
                    ☰ List
                  </button>
                  <button
                    type="button"
                    className={viewMode === "grid" ? "active" : ""}
                    onClick={() => setViewMode("grid")}
                    title="Grid view"
                  >
                    ⊞ Grid
                  </button>
                </div>
              </div>

              <div className="filters">
                <input
                  placeholder="Search company, role, location..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All statuses</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={workModeFilter}
                  onChange={(e) => setWorkModeFilter(e.target.value)}
                >
                  <option value="All">All modes</option>
                  {WORK_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="company">Company A–Z</option>
                  <option value="interview">Interview date</option>
                </select>
              </div>
            </div>

            {isLoading && <p className="loading-state">Loading jobs...</p>}

            {!isLoading && jobs.length === 0 ? (
              <div className="empty-state">
                <h3>No applications found</h3>
                <p>
                  Add a role or adjust your filters to see applications here.
                </p>
              </div>
            ) : viewMode === "list" ? (
              <div className="table-wrap">
                <table className="jobs-table">
                  <thead>
                    <tr>
                      <th>
                        <label className="role-select-header">
                          <input
                            type="checkbox"
                            className="job-checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            aria-label="Select all visible applications"
                          />
                          <span>Job Role</span>
                        </label>
                      </th>
                      <th>Company</th>
                      <th>Location</th>
                      <th>Status</th>
                      <th>Resume</th>
                      <th>Applied</th>
                      <th>Follow-Up / Next</th>
                      <th className="actions-col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobs.map((job) => (
                      <tr
                        key={job._id}
                        className={
                          selectedJobIds.includes(job._id) ? "row-selected" : ""
                        }
                      >
                        <td className="role-cell">
                          <div className="role-cell-select">
                            <input
                              type="checkbox"
                              className="job-checkbox"
                              checked={selectedJobIds.includes(job._id)}
                              onChange={() => toggleSelectJob(job._id)}
                              aria-label={`Select ${job.role} at ${job.company}`}
                            />
                            <div className="role-cell-text">
                              <button
                                type="button"
                                className="row-title-btn"
                                onClick={() => openEditModal(job)}
                              >
                                {job.role}
                              </button>
                              {job.salary && (
                                <span className="row-sub">{job.salary}</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="company-cell">
                          <span>{job.company}</span>
                          {job.jobUrl && (
                            <a
                              href={job.jobUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="table-link"
                              title="Open job posting"
                            >
                              ↗
                            </a>
                          )}
                        </td>
                        <td className="muted-cell">
                          {job.location || job.workMode || "—"}
                        </td>
                        <td>
                          <select
                            className={`table-status-select ${job.status.toLowerCase()}`}
                            value={job.status}
                            onChange={(e) =>
                              updateJob(job._id, { status: e.target.value })
                            }
                            aria-label={`Update status for ${job.company}`}
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {job.resumeVersion ? (
                            <span className="meta-pill">
                              {job.resumeVersion}
                            </span>
                          ) : (
                            <span className="muted-cell">—</span>
                          )}
                        </td>
                        <td className="muted-cell nowrap">
                          {new Date(job.appliedDate).toLocaleDateString()}
                        </td>
                        <td className="nowrap">
                          {isUpcomingInterview(job) ? (
                            <span className="meta-pill alert-info">
                              Interview{" "}
                              {new Date(job.interviewDate).toLocaleDateString()}
                            </span>
                          ) : isOverdueFollowUp(job) ? (
                            <span className="meta-pill alert-warn">
                              Overdue
                            </span>
                          ) : job.followUpDate ? (
                            <span className="muted-cell">
                              {new Date(job.followUpDate).toLocaleDateString()}
                            </span>
                          ) : (
                            <span className="muted-cell">—</span>
                          )}
                        </td>
                        <td className="actions-cell">
                          <button
                            type="button"
                            className="table-btn"
                            onClick={() => openEditModal(job)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="table-btn danger"
                            onClick={() => deleteJob(job._id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="job-list">
                {jobs.map((job) => (
                  <div className={`job-card ${
                      selectedJobIds.includes(job._id) ? "row-selected" : ""
                    }`} key={job._id}>
                    <div className="job-header">
                      <div>
                        <h3>{job.company}</h3>
                        <label className="card-role-select">
                          <input
                            type="checkbox"
                            className="job-checkbox"
                            checked={selectedJobIds.includes(job._id)}
                            onChange={() => toggleSelectJob(job._id)}
                            aria-label={`Select ${job.role} at ${job.company}`}
                          />
                        <p>{job.role}</p>
                        </label>
                      </div>
                      <span className={`status ${job.status.toLowerCase()}`}>
                        {job.status}
                      </span>
                    </div>

                    <div className="job-meta">
                      {job.workMode && (
                        <span className="meta-pill">{job.workMode}</span>
                      )}
                      {job.location && (
                        <span className="meta-pill">{job.location}</span>
                      )}
                      {job.salary && (
                        <span className="meta-pill">{job.salary}</span>
                      )}
                      {job.resumeVersion && (
                        <span className="meta-pill">
                          CV: {job.resumeVersion}
                        </span>
                      )}
                      {isUpcomingInterview(job) && (
                        <span className="meta-pill alert-info">
                          Interview:{" "}
                          {new Date(job.interviewDate).toLocaleDateString()}
                        </span>
                      )}
                      {isOverdueFollowUp(job) && (
                        <span className="meta-pill alert-warn">
                          Follow-up due
                        </span>
                      )}
                    </div>

                    {(job.notes || job.jobDescription) && (
                      <p className="job-description">
                        {job.notes || job.jobDescription}
                      </p>
                    )}

                    <small>
                      Applied {new Date(job.appliedDate).toLocaleDateString()}
                      {job.referral ? ` • Referral: ${job.referral}` : ""}
                      {job.jobUrl && (
                        <>
                          {" • "}
                          <a href={job.jobUrl} target="_blank" rel="noreferrer">
                            Job posting ↗
                          </a>
                        </>
                      )}
                    </small>

                    <div className="job-actions">
                      <select
                        value={job.status}
                        onChange={(e) =>
                          updateJob(job._id, { status: e.target.value })
                        }
                        aria-label={`Update status for ${job.company}`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => openEditModal(job)}
                      >
                        Edit
                      </button>
                      <button type="button" onClick={() => deleteJob(job._id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "kanban" && (
          <section className="kanban-board" aria-label="Kanban pipeline">
            {STATUSES.map((status) => {
              const columnJobs = jobs.filter((j) => j.status === status);
              return (
                <div
                  key={status}
                  className="kanban-column"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnStatus(status)}
                >
                  <div className="kanban-column-header">
                    <h3>{status}</h3>
                    <span className="kanban-count">{columnJobs.length}</span>
                  </div>

                  <div className="kanban-cards">
                    {columnJobs.map((job) => (
                      <div
                        key={job._id}
                        className="kanban-card"
                        draggable
                        onDragStart={() => setDraggedJobId(job._id)}
                        onClick={() => openEditModal(job)}
                      >
                        <strong>{job.company}</strong>
                        <p>{job.role}</p>
                        <div className="job-meta">
                          {job.salary && (
                            <span className="meta-pill">{job.salary}</span>
                          )}
                          {isOverdueFollowUp(job) && (
                            <span className="meta-pill alert-warn">
                              Follow-up
                            </span>
                          )}
                        </div>
                        <small>
                          {new Date(job.appliedDate).toLocaleDateString()}
                        </small>
                      </div>
                    ))}
                    {columnJobs.length === 0 && (
                      <p className="kanban-empty">Drop cards here</p>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {activeTab === "analytics" && (
          <div className="analytics-grid">
            <section className="panel">
              <div className="panel-header">
                <div>
                  <p>Pipeline breakdown</p>
                  <h2>Status distribution</h2>
                </div>
              </div>

              <div className="funnel-list">
                {STATUSES.map((status) => {
                  const count = stats?.byStatus?.[status] ?? 0;
                  const pct = stats?.total
                    ? Math.round((count / stats.total) * 100)
                    : 0;
                  return (
                    <div className="funnel-row" key={status}>
                      <div className="funnel-label">
                        <span>{status}</span>
                        <strong>
                          {count} ({pct}%)
                        </strong>
                      </div>
                      <div className="funnel-track">
                        <div
                          className={`funnel-fill ${status.toLowerCase()}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="panel">
              <div className="panel-header">
                <div>
                  <p>Action items</p>
                  <h2>Upcoming & Follow-ups</h2>
                </div>
              </div>

              <div className="action-section">
                <h3>Upcoming Interviews ({upcomingList.length})</h3>
                {upcomingList.length === 0 ? (
                  <p className="muted-copy">No upcoming interview dates set.</p>
                ) : (
                  upcomingList.map((job) => (
                    <div
                      className="action-item"
                      key={job._id}
                      onClick={() => openEditModal(job)}
                    >
                      <div>
                        <strong>{job.company}</strong>
                        <span>{job.role}</span>
                      </div>
                      <span className="meta-pill alert-info">
                        {new Date(job.interviewDate).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}

                <h3 style={{ marginTop: "20px" }}>
                  Overdue Follow-Ups ({followUpList.length})
                </h3>
                {followUpList.length === 0 ? (
                  <p className="muted-copy">All caught up on follow-ups.</p>
                ) : (
                  followUpList.map((job) => (
                    <div
                      className="action-item"
                      key={job._id}
                      onClick={() => openEditModal(job)}
                    >
                      <div>
                        <strong>{job.company}</strong>
                        <span>{job.role}</span>
                      </div>
                      <span className="meta-pill alert-warn">Follow up</span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
        {activeTab === "resumes" && <ResumeStudio jobs={jobs} />}
      </main>

      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <div>
                <p>New application</p>
                <h2>Add a role</h2>
              </div>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setShowAddModal(false)}
              >
                Close
              </button>
            </div>

            <form onSubmit={createJob} className="job-form">
              <div className="form-row">
                <label>
                  Company *
                  <input
                    placeholder="e.g. Stripe"
                    required
                    value={form.company}
                    onChange={(e) =>
                      setForm({ ...form, company: e.target.value })
                    }
                  />
                </label>

                <label>
                  Role *
                  <input
                    placeholder="e.g. Full-Stack Engineer"
                    required
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  Status
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Work mode
                  <select
                    value={form.workMode}
                    onChange={(e) =>
                      setForm({ ...form, workMode: e.target.value })
                    }
                  >
                    {WORK_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-row">
                <label>
                  Location
                  <input
                    placeholder="Hyderabad / Remote"
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value })
                    }
                  />
                </label>

                <label>
                  Salary / CTC
                  <input
                    placeholder="e.g. 14-18 LPA"
                    value={form.salary}
                    onChange={(e) =>
                      setForm({ ...form, salary: e.target.value })
                    }
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  Applied date
                  <input
                    type="date"
                    value={form.appliedDate}
                    onChange={(e) =>
                      setForm({ ...form, appliedDate: e.target.value })
                    }
                  />
                </label>

                <label>
                  Follow-up date
                  <input
                    type="date"
                    value={form.followUpDate}
                    onChange={(e) =>
                      setForm({ ...form, followUpDate: e.target.value })
                    }
                  />
                </label>
              </div>

              <label>
                Job URL
                <input
                  type="url"
                  placeholder="https://..."
                  value={form.jobUrl}
                  onChange={(e) => setForm({ ...form, jobUrl: e.target.value })}
                />
              </label>

              <div className="form-row">
                <label>
                  Resume version
                  <input
                    list="resume-versions-list"
                    placeholder="Select saved resume or type name"
                    value={form.resumeVersion}
                    onChange={(e) =>
                      setForm({ ...form, resumeVersion: e.target.value })
                    }
                  />
                </label>

                <label>
                  Referral
                  <input
                    placeholder="Contact name"
                    value={form.referral}
                    onChange={(e) =>
                      setForm({ ...form, referral: e.target.value })
                    }
                  />
                </label>
              </div>

              <label>
                Job description
                <textarea
                  placeholder="Tech stack, prep notes, recruiter details..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </label>

              <div className="modal-actions">
                <button type="submit">Add job</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingJob && (
        <div className="modal-backdrop" onClick={() => setEditingJob(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <div>
                <p>Edit application</p>
                <h2>{editingJob.company}</h2>
              </div>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setEditingJob(null)}
              >
                Close
              </button>
            </div>

            <form onSubmit={saveEditedJob} className="job-form">
              <div className="form-row">
                <label>
                  Company
                  <input
                    required
                    value={editingJob.company}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, company: e.target.value })
                    }
                  />
                </label>
                <label>
                  Role
                  <input
                    required
                    value={editingJob.role}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, role: e.target.value })
                    }
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  Status
                  <select
                    value={editingJob.status}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, status: e.target.value })
                    }
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Work mode
                  <select
                    value={editingJob.workMode}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, workMode: e.target.value })
                    }
                  >
                    {WORK_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-row">
                <label>
                  Location
                  <input
                    value={editingJob.location}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, location: e.target.value })
                    }
                  />
                </label>
                <label>
                  Salary / CTC
                  <input
                    value={editingJob.salary}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, salary: e.target.value })
                    }
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  Interview date
                  <input
                    type="date"
                    value={editingJob.interviewDate}
                    onChange={(e) =>
                      setEditingJob({
                        ...editingJob,
                        interviewDate: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Follow-up date
                  <input
                    type="date"
                    value={editingJob.followUpDate}
                    onChange={(e) =>
                      setEditingJob({
                        ...editingJob,
                        followUpDate: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  Resume version
                  <input
                    list="resume-versions-list"
                    placeholder="Select saved resume or type name"
                    value={editingJob.resumeVersion}
                    onChange={(e) =>
                      setEditingJob({
                        ...editingJob,
                        resumeVersion: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Referral
                  <input
                    value={editingJob.referral}
                    onChange={(e) =>
                      setEditingJob({ ...editingJob, referral: e.target.value })
                    }
                  />
                </label>
              </div>

              <label>
                Job URL
                <input
                  type="url"
                  value={editingJob.jobUrl}
                  onChange={(e) =>
                    setEditingJob({ ...editingJob, jobUrl: e.target.value })
                  }
                />
              </label>

              <label>
                Notes
                <textarea
                  value={editingJob.notes}
                  onChange={(e) =>
                    setEditingJob({ ...editingJob, notes: e.target.value })
                  }
                />
              </label>

              <div className="modal-actions">
                <button type="submit">Save changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
      <datalist id="resume-versions-list">
        {savedResumes.map((r) => (
          <option key={r._id} value={r.title}>
            {r.targetRole ? `${r.title} (${r.targetRole})` : r.title}
          </option>
        ))}
      </datalist>
    </div>
  );
}

export default Dashboard;
