import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";

function Signup() {
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setIsSubmitting(true);

        try {
            await api.post("/auth/signup", form);
            setSuccess("Signup successful. Redirecting to login...");
            setTimeout(() => navigate("/Login"), 700);
        } catch (err) {
            setError("Signup failed: " + (err.response?.data?.message || err.message));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="auth-page">
            <section className="auth-panel" aria-label="Create a Job Tracker account">
                <div className="auth-copy">
                    <span className="auth-badge">Job Tracker</span>
                    <h1>Build a cleaner pipeline for every application.</h1>
                    <p>
                        Save roles, track interview stages, and keep your next move visible from the first apply click.
                    </p>
                    <div className="auth-highlights" aria-label="Product highlights">
                        <span>Stage tracking</span>
                        <span>Searchable roles</span>
                        <span>Fast updates</span>
                    </div>
                </div>

                <form className="auth-form" onSubmit={handleSubmit}>
                    <div className="auth-form-header">
                        <p>Start tracking</p>
                        <h2>Create account</h2>
                    </div>

                    {error && <p className="form-error">{error}</p>}
                    {success && <p className="form-success">{success}</p>}

                    <label>
                        Name
                        <input
                            autoComplete="name"
                            placeholder="Alex Morgan"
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
                            placeholder="alex@example.com"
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
                            placeholder="Create a secure password"
                            required
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                        />
                    </label>

                    <button type="submit" disabled={isSubmitting}>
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
