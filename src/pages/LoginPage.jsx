import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "../components/Icon";

export function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await onLogin({ email: email.trim(), password });
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="wrap">
        <div className="auth-single">
          <form className="auth-card" onSubmit={handleSubmit} noValidate>
            <div className="ic" style={{ marginBottom: 14 }}>
              <Icon name="user" />
            </div>
            <h2>Welcome back</h2>
            <p className="auth-sub">
              New to CollabU? <Link to="/signup">Create an account</Link>
            </p>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="field">
              <label htmlFor="li-email">University email</label>
              <input
                id="li-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@univ-batna2.dz"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="li-password">Password</label>
              <input
                id="li-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-p auth-submit"
              disabled={submitting}
            >
              {submitting ? "Logging in..." : "Log in"}
            </button>

            <div className="demo-hint">
              Demo account: <code>sara.l@univ-batna2.dz</code> / <code>teamup2026</code>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
