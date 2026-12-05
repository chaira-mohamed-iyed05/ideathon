import { useMemo, useState } from "react";
import { Icon } from "./Icon";

function getFieldIcon(field) {
  if (field === "AI") return "spark";
  if (field === "Business") return "bulb";
  return "rocket";
}

export function ProjectsSection({ projects, requestedIds, onToggleJoin }) {
  const [activeField, setActiveField] = useState("All");

  const fields = useMemo(
    () => ["All", ...new Set(projects.map((p) => p.field))],
    [projects]
  );

  const visibleProjects = useMemo(
    () =>
      projects.filter(
        (p) => activeField === "All" || p.field === activeField
      ),
    [projects, activeField]
  );

  return (
    <section id="projects">
      <div className="wrap">
        <div className="sh">
          <h2>Explore projects looking for teammates</h2>
          <p>Filter by field and see which roles are still open.</p>
        </div>

        <div className="chips" role="group" aria-label="Filter projects by field">
          {fields.map((field) => (
            <button
              key={field}
              type="button"
              className={`chip ${field === activeField ? "on" : ""}`}
              aria-pressed={field === activeField}
              onClick={() => setActiveField(field)}
            >
              {field}
            </button>
          ))}
        </div>

        <div className="grid">
          {visibleProjects.map((project) => {
            const hasRequested = requestedIds.has(project.id);
            const joinedCount =
              project.maxMembers - project.openSpots + (hasRequested ? 1 : 0);
            const openCount = Math.max(
              0,
              project.openSpots - (hasRequested ? 1 : 0)
            );
            const progress = Math.min(
              100,
              (joinedCount / project.maxMembers) * 100
            );

            return (
              <article className="card" key={project.id}>
                <div className="ic">
                  <Icon name={getFieldIcon(project.field)} />
                </div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <div className="chips">
                  {project.need.map((skill) => (
                    <span className="chip" key={skill}>
                      {skill}
                    </span>
                  ))}
                </div>
                <div className="bar" aria-hidden="true">
                  <i style={{ width: `${progress}%` }} />
                </div>
                <div className="meta">
                  <span>
                    <Icon name="users" />
                    {joinedCount}/{project.maxMembers} joined
                  </span>
                  <span>
                    <Icon name="clock" />
                    {openCount} open
                  </span>
                  <button
                    type="button"
                    className={`btn card-action ${hasRequested ? "btn-done" : "btn-p"}`}
                    onClick={() => onToggleJoin(project)}
                  >
                    {hasRequested ? (
                      <>
                        <Icon name="check" />
                        Requested
                      </>
                    ) : (
                      "Join"
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
