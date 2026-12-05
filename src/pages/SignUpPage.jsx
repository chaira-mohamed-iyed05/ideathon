import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { INTEREST_OPTIONS, ROLE_OPTIONS, SKILL_OPTIONS } from "../data/mockData";
import { Icon } from "../components/Icon";

function toggleListItem(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function SignUpPage({ onSignup }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [university, setUniversity] = useState("");
  const [role, setRole] = useState(ROLE_OPTIONS[0]);
  const [skills, setSkills] = useState(["Python"]);
  const [customSkill, setCustomSkill] = useState("");
  const [hoursPerWeek, setHoursPerWeek] = useState(10);
  const [interests, setInterests] = useState(["Hackathons"]);
  const [bio, setBio] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const availableSkills = Array.from(new Set([...SKILL_OPTIONS, ...skills]));

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!skills.includes(trimmed)) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setCustomSkill("");
  };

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
    if (skills.length === 0) {
      setError("Pick at least one skill so teams can match with you.");
      return;
    }

    setSubmitting(true);
    try {
      await onSignup({
        name: name.trim(),
        email: email.trim(),
        password,
        university: university.trim(),
        role,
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
            <div className="tag">
              <Icon name="spark" />
              Create your CollabU account
            </div>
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

            <div className="field">
              <label htmlFor="su-role">Primary role</label>
              <select
                id="su-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {ROLE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Your skills ({skills.length} selected)</label>
              <div className="chips">
                {availableSkills.map((skill) => {
                  const selected = skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      className={`chip ${selected ? "on" : ""}`}
                      aria-pressed={selected}
                      onClick={() => setSkills((prev) => toggleListItem(prev, skill))}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>

              <div className="inline-add">
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomSkill();
                    }
                  }}
                  placeholder="Add another skill (e.g. Figma, Rust)"
                />
                <button type="button" className="btn btn-o" onClick={addCustomSkill}>
                  Add
                </button>
              </div>
            </div>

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

            <div className="field">
              <label>Interests &amp; goals</label>
              <div className="chips">
                {INTEREST_OPTIONS.map((interest) => {
                  const selected = interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      className={`chip ${selected ? "on" : ""}`}
                      aria-pressed={selected}
                      onClick={() =>
                        setInterests((prev) => toggleListItem(prev, interest))
                      }
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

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
