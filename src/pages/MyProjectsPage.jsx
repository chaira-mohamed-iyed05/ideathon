import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { api } from "../api";
import { Icon } from "../components/Icon";

function ProjectAiMatcher({ project, onToggleInvite }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isClosed = project.status !== "open" || project.openSpots <= 0;

  const handleFindMatches = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.aiMatchForProject(project.id, query.trim());
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="subpanel">
      <h4>AI Teammate Match for This Project</h4>

      {isClosed ? (
        <p className="subpanel-empty">
          Reopen this project to run AI teammate matching and send invites.
        </p>
      ) : (
        <>
          <form className="ai-project-form" onSubmit={handleFindMatches}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Optional note (e.g. free 10+ h/week, good at pitching)..."
              aria-label={`AI match note for ${project.title}`}
            />
            <button type="submit" className="btn btn-p btn-sm" disabled={loading}>
              {loading ? "Matching..." : "Find AI Matches"}
            </button>
          </form>

          {error && (
            <div className="form-error" role="alert" style={{ marginTop: 10, marginBottom: 0 }}>
              {error}
            </div>
          )}

          {result && (
            <div style={{ marginTop: 12 }}>
              <div className="ai-banner">
                <span className="ai-summary">{result.summary}</span>
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setResult(null)}
                >
                  Clear
                </button>
              </div>

              {(result.coveredSkills?.length > 0 || result.missingSkills?.length > 0) && (
                <div className="gap-box">
                  {result.coveredSkills?.length > 0 && (
                    <div className="gap-row">
                      <span className="gap-label">Team covers:</span>
                      <div className="chips">
                        {result.coveredSkills.map((sk) => (
                          <span className="chip mini-chip" key={sk}>
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {result.missingSkills?.length > 0 && (
                    <div className="gap-row">
                      <span className="gap-label">Missing to finish:</span>
                      <div className="chips">
                        {result.missingSkills.map((sk) => (
                          <span className="chip mini-chip on" key={sk}>
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {result.matches.length === 0 ? (
                <p className="subpanel-empty" style={{ marginTop: 10 }}>
                  No strong candidate matches found right now.
                </p>
              ) : (
                <ul className="request-list" style={{ marginTop: 10 }}>
                  {result.matches.map((match) => {
                    const existingInvite = project.invites.find(
                      (inv) => inv.student.id === match.student.id
                    );
                    const isPending = existingInvite?.status === "pending";
                    const missingLower = new Set(
                      [
                        ...(result.missingSkills || []),
                        ...(match.fillsGaps || []),
                        ...project.need,
                      ].map((s) => s.toLowerCase())
                    );

                    return (
                      <li key={match.student.id} className="request-item ai-match-item">
                        <div className="request-info" style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <strong>{match.student.name}</strong>
                            <span>
                              {match.student.role} · {match.student.hoursPerWeek} h/week
                            </span>
                          </div>
                          <div className="chips" style={{ marginTop: 6 }}>
                            {match.student.skills.map((sk) => (
                              <span
                                className={`chip mini-chip ${
                                  missingLower.has(sk.toLowerCase()) ? "on" : ""
                                }`}
                                key={sk}
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                          <p className="match-reason" style={{ marginTop: 8 }}>
                            {match.reason}
                          </p>
                        </div>

                        <button
                          type="button"
                          className={`btn btn-sm ${isPending ? "btn-done" : "btn-p"}`}
                          onClick={() => onToggleInvite(project.id, match.student)}
                        >
                          {isPending ? (
                            <>
                              <Icon name="check" />
                              Invited
                            </>
                          ) : (
                            "Invite"
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function MyProjectsPage({
  user,
  dashboard,
  onToggleProjectStatus,
  onUpdateProjectSize,
  onRemoveMember,
  onRespondJoinRequest,
  onRespondInvite,
  onToggleInvite,
  onFindTeammatesForProject,
}) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const { ownedProjects, myJoinRequests, myInvitations } = dashboard;

  return (
    <section className="auth-page">
      <div className="wrap">
        <div className="section-head-row">
          <div className="sh" style={{ marginBottom: 0 }}>
            <h2>My Projects &amp; Team Building</h2>
            <p>
              Manage projects you own, find AI-matched teammates per project, and
              review join requests or invitations.
            </p>
          </div>
          <Link to="/start-project" className="btn btn-p">
            <Icon name="bulb" />
            Start a Project
          </Link>
        </div>

        {/* Owned Projects */}
        <div className="manage-block">
          <h3 className="block-title">Projects You Own ({ownedProjects.length})</h3>

          {ownedProjects.length === 0 ? (
            <div className="card empty-card">
              <p>
                You haven&apos;t proposed a project yet. Start a project to unlock AI
                team matching, send invites, and receive join requests from students.
              </p>
              <div>
                <Link to="/start-project" className="btn btn-p">
                  Start Your First Project
                </Link>
              </div>
            </div>
          ) : (
            <div className="manage-grid">
              {ownedProjects.map((project) => {
                const isOpen = project.status === "open";
                const joined = Math.max(1, project.maxMembers - project.openSpots);
                const progress = Math.min(100, (joined / project.maxMembers) * 100);
                const pendingRequests = project.requests.filter((r) => r.status === "pending");

                return (
                  <article className="card manage-card" key={project.id}>
                    <div className="mrow">
                      <div>
                        <h3>{project.title}</h3>
                        <p>{project.field}</p>
                      </div>
                      <span className={`status-pill ${isOpen ? "open" : "closed"}`}>
                        {isOpen ? "Open" : "Closed"}
                      </span>
                    </div>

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
                        {joined}/{project.maxMembers} joined
                      </span>
                      <span>
                        <Icon name="clock" />
                        {project.openSpots} open
                      </span>
                    </div>

                    <div className="size-control">
                      <span>
                        Team size: <strong>{project.maxMembers}</strong> members ({project.openSpots} open)
                      </span>
                      <div className="size-btns">
                        <button
                          type="button"
                          className="btn btn-o btn-sm"
                          aria-label={`Decrease team size for ${project.title}`}
                          disabled={project.maxMembers <= Math.max(2, joined)}
                          onClick={() =>
                            onUpdateProjectSize(project.id, project.maxMembers - 1)
                          }
                        >
                          −
                        </button>
                        <button
                          type="button"
                          className="btn btn-o btn-sm"
                          aria-label={`Increase team size for ${project.title}`}
                          disabled={project.maxMembers >= 12}
                          onClick={() =>
                            onUpdateProjectSize(project.id, project.maxMembers + 1)
                          }
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="manage-actions">
                      <button
                        type="button"
                        className="btn btn-o"
                        onClick={() => onFindTeammatesForProject(project)}
                      >
                        <Icon name="search" />
                        Browse Directory
                      </button>
                      <button
                        type="button"
                        className="btn btn-o"
                        onClick={() =>
                          onToggleProjectStatus(project.id, isOpen ? "closed" : "open")
                        }
                      >
                        {isOpen ? "Close Project" : "Reopen Project"}
                      </button>
                    </div>

                    {/* Current Team Members */}
                    <div className="subpanel">
                      <h4>Team Members ({project.members?.length || 1})</h4>
                      <ul className="request-list">
                        {(project.members || []).map((member) => (
                          <li key={member.id} className="request-item">
                            <div className="request-info">
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <strong>{member.name}</strong>
                                {member.isOwner && (
                                  <span className="you-badge" style={{ marginLeft: 0 }}>
                                    Owner
                                  </span>
                                )}
                              </div>
                              <span>
                                {member.role} · {member.hoursPerWeek} h/week
                              </span>
                              <div className="chips" style={{ marginTop: 6 }}>
                                {member.skills.slice(0, 4).map((sk) => (
                                  <span className="chip mini-chip" key={sk}>
                                    {sk}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {!member.isOwner && (
                              <button
                                type="button"
                                className="btn btn-o btn-sm"
                                onClick={() => onRemoveMember(project.id, member)}
                              >
                                Remove
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Project-Specific AI Matching */}
                    <ProjectAiMatcher
                      project={project}
                      onToggleInvite={onToggleInvite}
                    />

                    {/* Incoming Join Requests */}
                    <div className="subpanel">
                      <h4>
                        Join Requests ({pendingRequests.length} pending)
                      </h4>
                      {project.requests.length === 0 ? (
                        <p className="subpanel-empty">
                          No students have requested to join yet.
                        </p>
                      ) : (
                        <ul className="request-list">
                          {project.requests.map((req) => (
                            <li key={req.student.id} className="request-item">
                              <div className="request-info">
                                <strong>{req.student.name}</strong>
                                <span>
                                  {req.student.role} · {req.student.hoursPerWeek} h/week
                                </span>
                                <div className="chips" style={{ marginTop: 6 }}>
                                  {req.student.skills.slice(0, 4).map((sk) => (
                                    <span className="chip mini-chip" key={sk}>
                                      {sk}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {req.status === "pending" ? (
                                <div className="request-btns">
                                  <button
                                    type="button"
                                    className="btn btn-p btn-sm"
                                    onClick={() =>
                                      onRespondJoinRequest(
                                        project.id,
                                        req.student.id,
                                        "accept"
                                      )
                                    }
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-o btn-sm"
                                    onClick={() =>
                                      onRespondJoinRequest(
                                        project.id,
                                        req.student.id,
                                        "decline"
                                      )
                                    }
                                  >
                                    Decline
                                  </button>
                                </div>
                              ) : (
                                <span className={`status-pill ${req.status}`}>
                                  {req.status}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Sent Invites */}
                    <div className="subpanel">
                      <h4>Sent Invitations ({project.invites.length})</h4>
                      {project.invites.length === 0 ? (
                        <p className="subpanel-empty">
                          Use AI Teammate Match above or browse the directory to invite students.
                        </p>
                      ) : (
                        <ul className="mini-list">
                          {project.invites.map((inv) => (
                            <li key={inv.student.id}>
                              <div>
                                <strong>{inv.student.name}</strong>{" "}
                                <span>· {inv.student.role}</span>
                              </div>
                              <span className={`status-pill ${inv.status}`}>
                                {inv.status}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom 2 columns: Invitations Received & Your Join Requests */}
        <div className="profile-layout" style={{ marginTop: 32 }}>
          <div className="card">
            <h3>Invitations For You ({myInvitations.length})</h3>
            {myInvitations.length === 0 ? (
              <p>
                No project owners have invited you yet. Make sure your skills are up to date in{" "}
                <Link to="/profile">your profile</Link>.
              </p>
            ) : (
              <ul className="request-list">
                {myInvitations.map((inv) => (
                  <li key={inv.projectId} className="request-item">
                    <div className="request-info">
                      <strong>{inv.title}</strong>
                      <span>
                        by {inv.ownerName} · {inv.field}
                      </span>
                    </div>
                    {inv.status === "pending" ? (
                      <div className="request-btns">
                        <button
                          type="button"
                          className="btn btn-p btn-sm"
                          onClick={() => onRespondInvite(inv.projectId, "accept")}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn btn-o btn-sm"
                          onClick={() => onRespondInvite(inv.projectId, "decline")}
                        >
                          Decline
                        </button>
                      </div>
                    ) : (
                      <span className={`status-pill ${inv.status}`}>{inv.status}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <h3>Your Join Requests ({myJoinRequests.length})</h3>
            {myJoinRequests.length === 0 ? (
              <p>
                You haven&apos;t requested to join any projects yet.{" "}
                <Link to="/#projects">Explore open projects</Link>.
              </p>
            ) : (
              <ul className="mini-list">
                {myJoinRequests.map((req) => (
                  <li key={req.projectId}>
                    <div>
                      <strong>{req.title}</strong>
                      <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>
                        by {req.ownerName} · {req.field}
                      </div>
                    </div>
                    <span className={`status-pill ${req.status}`}>{req.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
