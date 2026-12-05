import { useMemo, useState } from "react";
import { Icon } from "./Icon";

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
  currentUserId,
  invitedIds,
  onToggleInvite,
}) {
  const [neededSkills, setNeededSkills] = useState(
    () => new Set(["Python", "NLP"])
  );

  const allSkills = useMemo(
    () => [...new Set(students.flatMap((s) => s.skills))].sort(),
    [students]
  );

  const rankedStudents = useMemo(() => {
    return [...students]
      .map((student) => ({
        ...student,
        score: computeMatchScore(student, neededSkills),
      }))
      .sort((a, b) => b.score - a.score);
  }, [students, neededSkills]);

  const toggleSkill = (skill) => {
    setNeededSkills((prev) => {
      const next = new Set(prev);
      if (next.has(skill)) {
        next.delete(skill);
      } else {
        next.add(skill);
      }
      return next;
    });
  };

  return (
    <section className="alt" id="teammates">
      <div className="wrap">
        <div className="sh">
          <h2>Find teammates who fill your gaps</h2>
          <p>
            Pick the skills your project needs. Students are ranked by how well
            their skills, interests and availability match.
          </p>
        </div>

        <div className="chips" role="group" aria-label="Skills you need">
          {allSkills.map((skill) => {
            const active = neededSkills.has(skill);
            return (
              <button
                key={skill}
                type="button"
                className={`chip ${active ? "on" : ""}`}
                aria-pressed={active}
                onClick={() => toggleSkill(skill)}
              >
                {skill}
              </button>
            );
          })}
        </div>

        <div className="grid">
          {rankedStudents.map((student) => {
            const isSelf = currentUserId && student.id === currentUserId;
            const invited = invitedIds.has(student.id);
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
                  <b className="score">{student.score}%</b>
                </div>

                <div className="bar" aria-hidden="true">
                  <i style={{ width: `${student.score}%` }} />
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
                      onClick={() => onToggleInvite(student)}
                    >
                      {invited ? (
                        <>
                          <Icon name="check" />
                          Invited
                        </>
                      ) : (
                        "Invite"
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
