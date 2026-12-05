import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { INTEREST_OPTIONS, ROLE_OPTIONS, SKILL_OPTIONS } from "../data/mockData";
import { Icon } from "../components/Icon";

function toggleItem(list, value) {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}

export function ProfilePage({
  user,
  projects,
  students,
  requestedIds,
  invitedIds,
  onSaveProfile,
}) {
  const [name, setName] = useState(user?.name || "");
  const [university, setUniversity] = useState(user?.university || "");
  const [role, setRole] = useState(user?.role || ROLE_OPTIONS[0]);
  const [skills, setSkills] = useState(user?.skills || []);
  const [hoursPerWeek, setHoursPerWeek] = useState(user?.hoursPerWeek || 8);
  const [interests, setInterests] = useState(user?.interests || []);
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setUniversity(user.university || "");
    setRole(user.role);
    setSkills(user.skills);
    setHoursPerWeek(user.hoursPerWeek);
    setInterests(user.interests);
    setBio(user.bio || "");
  }, [user]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const availableSkills = Array.from(new Set([...SKILL_OPTIONS, ...skills]));
  const joinedProjects = projects.filter((p) => requestedIds.has(p.id));
  const invitedStudents = students.filter((s) => invitedIds.has(s.id));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        name: name.trim(),
        university: university.trim(),
        role,
        skills,
        hoursPerWeek,
        interests,
        bio: bio.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="wrap">
        <div className="sh">
          <h2>Your CollabU Profile</h2>
          <p>Signed in as {user.email}. Changes are saved to your local SQLite database.</p>
        </div>

        <div className="profile-layout">
          <form className="auth-card" onSubmit={handleSubmit}>
            <h3>Edit Profile</h3>
            <div className="form-grid" style={{ marginTop: 16 }}>
              <div className="field">
                <label htmlFor="pf-name">Full name</label>
                <input
                  id="pf-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="pf-univ">University</label>
                <input
                  id="pf-univ"
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="pf-role">Primary role</label>
              <select
                id="pf-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Skills</label>
              <div className="chips">
                {availableSkills.map((skill) => {
                  const active = skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      className={`chip ${active ? "on" : ""}`}
                      onClick={() => setSkills((prev) => toggleItem(prev, skill))}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field">
              <label htmlFor="pf-hours">
                Weekly availability: <strong>{hoursPerWeek} h / week</strong>
              </label>
              <input
                id="pf-hours"
                type="range"
                min="2"
                max="30"
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label>Interests</label>
              <div className="chips">
                {INTEREST_OPTIONS.map((interest) => {
                  const active = interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      className={`chip ${active ? "on" : ""}`}
                      onClick={() =>
                        setInterests((prev) => toggleItem(prev, interest))
                      }
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field">
              <label htmlFor="pf-bio">Bio</label>
              <textarea
                id="pf-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-p" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>

          <div className="profile-side">
            <div className="card">
              <div className="ic">
                <Icon name="rocket" />
              </div>
              <h3>Project Join Requests ({joinedProjects.length})</h3>
              {joinedProjects.length === 0 ? (
                <p>
                  No project requests yet. <Link to="/#projects">Explore projects</Link> to
                  join a team.
                </p>
              ) : (
                <ul className="mini-list">
                  {joinedProjects.map((project) => (
                    <li key={project.id}>
                      <strong>{project.title}</strong>
                      <span>{project.field}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card">
              <div className="ic">
                <Icon name="users" />
              </div>
              <h3>Invited Teammates ({invitedStudents.length})</h3>
              {invitedStudents.length === 0 ? (
                <p>
                  No invitations sent yet. <Link to="/#teammates">Find teammates</Link> to
                  build your squad.
                </p>
              ) : (
                <ul className="mini-list">
                  {invitedStudents.map((student) => (
                    <li key={student.id}>
                      <strong>{student.name}</strong>
                      <span>{student.role}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
