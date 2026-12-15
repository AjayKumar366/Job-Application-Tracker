import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";

function Login() {
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const res = await api.post("/auth/login", form);
            localStorage.setItem("token", res.data.token);
            navigate("/Dashboard");
        } catch (err) {
            setError("Login failed: " + (err.response?.data?.message || err.message));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="auth-page">
            <section className="auth-panel auth-panel-login" aria-label="Log in to Job Tracker">
                <div className="auth-copy">
                    <span className="auth-badge">Job Tracker</span>
                    <h1>Pick up exactly where your search left off.</h1>
                    <p>
                        Review saved companies, update statuses, and keep your application history organized.
                    </p>
                    
                </div>

                <form className="auth-form" onSubmit={handleSubmit}>
                    <div className="auth-form-header">
                        <p>Welcome back</p>
                        <h2>Log in</h2>
                    </div>

                    {error && <p className="form-error">{error}</p>}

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
                            autoComplete="current-password"
                            type="password"
                            placeholder="Enter your password"
                            required
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                        />
                    </label>

                    <button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Logging in..." : "Log in"}
                    </button>

                    <p className="auth-switch">
                        New to Job Tracker? <Link to="/Signup">Create account</Link>
                    </p>
                </form>
            </section>
        </main>
    );
}

export default Login;
