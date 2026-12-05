import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { INTEREST_OPTIONS, ROLE_OPTIONS, SKILL_OPTIONS } from "../data/mockData";
import { Icon } from "../components/Icon";
import { SelectWithOther } from "../components/SelectWithOther";
import { TagPicker } from "../components/TagPicker";

export function SignUpPage({ onSignup }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [university, setUniversity] = useState("");
  const [role, setRole] = useState(ROLE_OPTIONS[0]);
  const [skills, setSkills] = useState(["Python"]);
  const [hoursPerWeek, setHoursPerWeek] = useState(10);
  const [interests, setInterests] = useState(["Hackathons"]);
  const [bio, setBio] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setError("Please enter a valid university email.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!role.trim()) {
      setError("Please enter your primary role.");
      return;
    }
    if (skills.length === 0) {
      setError("Pick or add at least one skill so teams can match with you.");
      return;
    }

    setSubmitting(true);
    try {
      await onSignup({
        name: name.trim(),
        email: email.trim(),
        password,
        university: university.trim(),
        role: role.trim(),
        skills,
        hoursPerWeek,
        interests,
        bio: bio.trim(),
      });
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
        <div className="auth-shell">
          <div className="auth-aside">
            <div className="tag">Create your CollabU account</div>
            <h1>Build your student profile once. Get matched everywhere.</h1>
            <p>
              Tell us what you bring to a team, how many hours you have each week, and
              the kind of projects you want to build.
            </p>
            <ul className="auth-perks">
              <li>
                <Icon name="check" />
                Saved directly to your local CollabU database
              </li>
              <li>
                <Icon name="check" />
                Appear in the teammate matcher right away
              </li>
              <li>
                <Icon name="check" />
                Join projects and invite students persistently
              </li>
            </ul>
          </div>

          <form className="auth-card" onSubmit={handleSubmit} noValidate>
            <h2>Sign Up</h2>
            <p className="auth-sub">
              Already have an account? <Link to="/login">Log in</Link>
            </p>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="su-name">Full name</label>
                <input
                  id="su-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Amine K."
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="su-university">University / Campus</label>
                <input
                  id="su-university"
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="University of Batna 2"
                />
              </div>

              <div className="field">
                <label htmlFor="su-email">University email</label>
                <input
                  id="su-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@univ-batna2.dz"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="su-password">Password</label>
                <input
                  id="su-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                />
              </div>
            </div>

            <SelectWithOther
              id="su-role"
              label="Primary role"
              value={role}
              options={ROLE_OPTIONS}
              onChange={setRole}
              otherPlaceholder="Write your role (e.g. Cybersecurity, 3D Artist)"
            />

            <TagPicker
              label={`Your skills (${skills.length} selected)`}
              selected={skills}
              options={SKILL_OPTIONS}
              onChange={setSkills}
              placeholder="Add another skill (e.g. Figma, Rust)"
            />

            <div className="field">
              <label htmlFor="su-hours">
                Weekly availability: <strong>{hoursPerWeek} h / week</strong>
              </label>
              <input
                id="su-hours"
                type="range"
                min="2"
                max="30"
                step="1"
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(Number(e.target.value))}
              />
            </div>

            <TagPicker
              label="Interests & goals"
              selected={interests}
              options={INTEREST_OPTIONS}
              onChange={setInterests}
              placeholder="Add another interest (e.g. HealthTech, Web3)"
            />

            <div className="field">
              <label htmlFor="su-bio">Short bio (optional)</label>
              <textarea
                id="su-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="What are you excited to build at this ideathon?"
              />
            </div>

            <button
              type="submit"
              className="btn btn-p auth-submit"
              disabled={submitting}
            >
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
