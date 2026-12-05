import { useMemo, useState } from "react";
import { Icon } from "./Icon";
import { SearchBar } from "./SearchBar";

function getInitials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("");
}

function computeMatchScore(student, neededSkills) {
  if (neededSkills.size === 0) {
    return Math.round(Math.min(100, student.hoursPerWeek * 5));
  }
  const matchingCount = student.skills.filter((skill) =>
    neededSkills.has(skill)
  ).length;
  const skillRatio = matchingCount / neededSkills.size;
  const availabilityRatio = Math.min(student.hoursPerWeek, 10) / 10;
  return Math.round(100 * (0.7 * skillRatio + 0.3 * availabilityRatio));
}

export function TeammatesSection({
  students,
  projects,
  currentUserId,
  neededSkills,
  onToggleNeededSkill,
  invitedStudentIds,
  onOpenInvite,
}) {
  const [query, setQuery] = useState("");

  const allSkills = useMemo(
    () => [...new Set(students.flatMap((s) => s.skills))].sort(),
    [students]
  );

  const projectsByOwner = useMemo(() => {
    const map = new Map();
    for (const project of projects) {
      if (!project.ownerId) continue;
      if (!map.has(project.ownerId)) map.set(project.ownerId, []);
      map.get(project.ownerId).push(project.title);
    }
    return map;
  }, [projects]);

  const visibleStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...students]
      .filter((student) => {
        if (!q) return true;
        const ownedTitles = projectsByOwner.get(student.id) || [];
        return (
          student.name.toLowerCase().includes(q) ||
          student.role.toLowerCase().includes(q) ||
          student.skills.some((skill) => skill.toLowerCase().includes(q)) ||
          ownedTitles.some((title) => title.toLowerCase().includes(q))
        );
      })
      .map((student) => ({
        ...student,
        score: computeMatchScore(student, neededSkills),
      }))
      .sort((a, b) => b.score - a.score);
  }, [students, projectsByOwner, query, neededSkills]);

  return (
    <section className="alt" id="teammates">
      <div className="wrap">
        <div className="sh">
          <h2>Find teammates who fill your gaps</h2>
          <p>
            Search by name or project, pick the skills you need, and invite matching
            students to one of your projects.
          </p>
        </div>

        <div className="filter-bar" style={{ marginTop: 0 }}>
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search teammates by name, role, skill, or project..."
            ariaLabel="Search teammates"
          />
          <div className="chips" role="group" aria-label="Skills you need">
            {allSkills.map((skill) => {
              const active = neededSkills.has(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  className={`chip ${active ? "on" : ""}`}
                  aria-pressed={active}
                  onClick={() => onToggleNeededSkill(skill)}
                >
                  {skill}
                </button>
              );
            })}
          </div>
        </div>

        {visibleStudents.length === 0 ? (
          <div className="card empty-card" style={{ marginTop: 24 }}>
            <p>No teammates match &ldquo;{query}&rdquo;.</p>
            <div>
              <button
                type="button"
                className="btn btn-o"
                onClick={() => setQuery("")}
              >
                Clear Search
              </button>
            </div>
          </div>
        ) : (
          <div className="grid">
            {visibleStudents.map((student) => {
              const isSelf = currentUserId && student.id === currentUserId;
              const invited = invitedStudentIds.has(student.id);
              return (
                <article className="card" key={student.id}>
                  <div className="mrow">
                    <div className="av">{getInitials(student.name)}</div>
                    <div>
                      <h3>
                        {student.name}
                        {isSelf && <span className="you-badge">You</span>}
                      </h3>
                      <p>{student.role}</p>
                    </div>
                  </div>

                  <div className="chips">
                    {student.skills.map((skill) => (
                      <span
                        key={skill}
                        className={`chip ${neededSkills.has(skill) ? "on" : ""}`}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="meta">
                    <span>
                      <Icon name="clock" />
                      {student.hoursPerWeek} h/week
                    </span>
                    {!isSelf && (
                      <button
                        type="button"
                        className={`btn card-action ${invited ? "btn-o active" : "btn-o"}`}
                        onClick={() => onOpenInvite(student)}
                      >
                        {invited ? (
                          <>
                            <Icon name="check" />
                            Invited
                          </>
                        ) : (
                          "Invite to Project"
                        )}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
