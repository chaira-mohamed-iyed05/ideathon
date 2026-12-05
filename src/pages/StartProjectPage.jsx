import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FIELD_OPTIONS, SKILL_OPTIONS } from "../data/mockData";
import { Icon } from "../components/Icon";
import { SelectWithOther } from "../components/SelectWithOther";
import { TagPicker } from "../components/TagPicker";

export function StartProjectPage({ user, onCreateProject }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [field, setField] = useState(FIELD_OPTIONS[0]);
  const [description, setDescription] = useState("");
  const [maxMembers, setMaxMembers] = useState(4);
  const [need, setNeed] = useState(["Python", "UI/UX"]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (title.trim().length < 3) {
      setError("Project title must be at least 3 characters.");
      return;
    }
    if (!field.trim()) {
      setError("Please choose or write a project field.");
      return;
    }
    if (description.trim().length < 10) {
      setError("Please describe your project idea (at least 10 characters).");
      return;
    }
    if (need.length === 0) {
      setError("Select or add at least one skill you are looking for.");
      return;
    }

    setSubmitting(true);
    try {
      await onCreateProject({
        title: title.trim(),
        field: field.trim(),
        description: description.trim(),
        maxMembers,
        need,
      });
      navigate("/my-projects");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <section className="auth-page">
        <div className="wrap">
          <div className="auth-single">
            <div className="auth-card">
              <div className="ic" style={{ marginBottom: 14 }}>
                <Icon name="bulb" />
              </div>
              <h2>Start a Project</h2>
              <p className="auth-sub">
                Sign up or log in first so students know who owns the project and where to send join requests.
              </p>
              <div className="modal-actions">
                <Link to="/signup" className="btn btn-p">
                  Create Account
                </Link>
                <Link to="/login" className="btn btn-o">
                  Log in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="auth-page">
      <div className="wrap">
        <div className="auth-shell">
          <div className="auth-aside">
            <div className="tag">
              <Icon name="bulb" />
              Propose an idea
            </div>
            <h1>Start a project and build the right team.</h1>
            <p>
              Share what you want to build, pick the skills you are missing, and manage
              incoming join requests or invite matched teammates directly to this project.
            </p>
            <ul className="auth-perks">
              <li>
                <Icon name="check" />
                You become the project owner automatically
              </li>
              <li>
                <Icon name="check" />
                Match and invite students specifically for this project
              </li>
              <li>
                <Icon name="check" />
                Accept requests or open &amp; close spots anytime
              </li>
            </ul>
          </div>

          <form className="auth-card" onSubmit={handleSubmit} noValidate>
            <h2>Propose Your Project</h2>
            <p className="auth-sub">
              Already launched one? <Link to="/my-projects">Manage your projects</Link>
            </p>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="sp-title">Project title</label>
                <input
                  id="sp-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Smart Campus Map"
                  required
                />
              </div>

              <SelectWithOther
                id="sp-field"
                label="Field"
                value={field}
                options={FIELD_OPTIONS}
                onChange={setField}
                otherPlaceholder="Write a field (e.g. HealthTech, FinTech)"
              />
            </div>

            <div className="field">
              <label htmlFor="sp-desc">Short pitch &amp; goal</label>
              <textarea
                id="sp-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What problem does it solve and what roles are you looking for?"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="sp-size">
                Team size: <strong>{maxMembers} members</strong> (you + {maxMembers - 1} open spots)
              </label>
              <input
                id="sp-size"
                type="range"
                min="2"
                max="8"
                step="1"
                value={maxMembers}
                onChange={(e) => setMaxMembers(Number(e.target.value))}
              />
            </div>

            <TagPicker
              label={`Skills you need (${need.length} selected)`}
              selected={need}
              options={SKILL_OPTIONS}
              onChange={setNeed}
              placeholder="Add another needed skill (e.g. Figma, Docker)"
            />

            <button
              type="submit"
              className="btn btn-p auth-submit"
              disabled={submitting}
            >
              {submitting ? "Launching project..." : "Launch Project"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
