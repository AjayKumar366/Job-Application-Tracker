import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.3 7.3 24 12 24z" />
    <path fill="#FBBC05" d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.3C.5 8.2 0 10.1 0 12s.5 3.8 1.3 5.4l4-3.1z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
  </svg>
);

function Signup({ darkMode, setDarkMode }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const apiBase = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      await api.post("/auth/signup", form);
      setSuccess("Account created. Redirecting to login...");
      setTimeout(() => navigate("/Login"), 700);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = `${apiBase}/gmail/google-login`;
  };

  return (
    <main className="auth-page">
      <button
        type="button"
        className="auth-theme-toggle"
        onClick={() => setDarkMode((prev) => !prev)}
      >
        {darkMode ? "Light mode" : "Dark mode"}
      </button>

      <section className="auth-panel" aria-label="Create a Job Tracker account">
        <div className="auth-copy">
          <span className="auth-badge">Job Tracker</span>
          <h1>Build a cleaner pipeline for every application.</h1>
          <p>
            Save roles, sync confirmation emails automatically, and tailor your resume for every opening from one workspace.
          </p>
          <div className="auth-highlights" aria-label="Product highlights">
            <span>Stage tracking</span>
            <span>Gmail sync</span>
            <span>ATS matcher</span>
          </div>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-form-header">
            <p>Start tracking</p>
            <h2>Create account</h2>
          </div>

          {error && <p className="form-error">{error}</p>}
          {success && <p className="form-success">{success}</p>}

          <button type="button" className="google-auth-btn" onClick={handleGoogleLogin}>
            <GoogleIcon />
            Continue with Google
          </button>

          <div className="auth-divider">or sign up with email</div>

          <label>
            Name
            <input
              autoComplete="name"
              placeholder="Your name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label>
            Email
            <input
              autoComplete="email"
              type="email"
              placeholder="you@example.com"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>

          <label>
            Password
            <input
              autoComplete="new-password"
              type="password"
              placeholder="At least 8 characters"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>

          <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : "Create account"}
          </button>

          <p className="auth-switch">
            Already have an account? <Link to="/Login">Log in</Link>
          </p>
        </form>
      </section>
    </main>
  );
}

export default Signup;