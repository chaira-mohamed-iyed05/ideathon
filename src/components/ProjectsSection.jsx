import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import { SearchBar } from "./SearchBar";

function getFieldIcon(field) {
  if (field === "AI") return "spark";
  if (field === "Business") return "bulb";
  return "rocket";
}

export function ProjectsSection({
  projects,
  currentUserId,
  requestStatusByProject,
  onToggleJoin,
}) {
  const [activeField, setActiveField] = useState("All");
  const [query, setQuery] = useState("");

  const fields = useMemo(
    () => ["All", ...new Set(projects.map((p) => p.field))],
    [projects]
  );

  const visibleProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (activeField !== "All" && p.field !== activeField) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.field.toLowerCase().includes(q) ||
        p.need.some((skill) => skill.toLowerCase().includes(q))
      );
    });
  }, [projects, activeField, query]);

  return (
    <section id="projects">
      <div className="wrap">
        <div className="section-head-row">
          <div className="sh" style={{ marginBottom: 0 }}>
            <h2>Explore projects looking for teammates</h2>
            <p>Filter by field, search by project or owner, and request to join open spots.</p>
          </div>
          <Link to="/start-project" className="btn btn-p">
            <Icon name="bulb" />
            Start a Project
          </Link>
        </div>

        <div className="filter-bar">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search projects by name, owner, or skill..."
            ariaLabel="Search projects"
          />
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
        </div>

        {visibleProjects.length === 0 ? (
          <div className="card empty-card" style={{ marginTop: 24 }}>
            <p>No projects match your current search or filter.</p>
            <div>
              <button
                type="button"
                className="btn btn-o"
                onClick={() => {
                  setQuery("");
                  setActiveField("All");
                }}
              >
                Reset Filters
              </button>
            </div>
          </div>
        ) : (
          <div className="grid">
            {visibleProjects.map((project) => {
              const isOwner = currentUserId && project.ownerId === currentUserId;
              const isClosed = project.status !== "open" || project.openSpots <= 0;
              const requestStatus = requestStatusByProject.get(project.id);
              const joinedCount = Math.max(1, project.maxMembers - project.openSpots);
              const progress = Math.min(100, (joinedCount / project.maxMembers) * 100);

              return (
                <article className="card" key={project.id}>
                  <div className="mrow">
                    <div className="ic">
                      <Icon name={getFieldIcon(project.field)} />
                    </div>
                    <span className="owner-line">by {project.ownerName}</span>
                    {isOwner ? (
                      <span className="you-badge" style={{ marginLeft: "auto" }}>
                        Yours
                      </span>
                    ) : isClosed ? (
                      <span className="status-pill closed" style={{ marginLeft: "auto" }}>
                        Closed
                      </span>
                    ) : null}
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
                      {project.openSpots} open
                    </span>

                    {isOwner ? (
                      <Link to="/my-projects" className="btn btn-o card-action">
                        Manage
                      </Link>
                    ) : requestStatus === "accepted" ? (
                      <span className="btn btn-done card-action">
                        <Icon name="check" />
                        Joined
                      </span>
                    ) : isClosed ? (
                      <button
                        type="button"
                        className="btn btn-o card-action"
                        disabled
                      >
                        Closed
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`btn card-action ${
                          requestStatus === "pending" ? "btn-done" : "btn-p"
                        }`}
                        onClick={() => onToggleJoin(project)}
                      >
                        {requestStatus === "pending" ? (
                          <>
                            <Icon name="check" />
                            Requested
                          </>
                        ) : (
                          "Join"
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
