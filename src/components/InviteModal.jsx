import { useEffect } from "react";
import { Link } from "react-router-dom";

export function InviteModal({
  student,
  ownedProjects,
  onToggleInvite,
  onClose,
}) {
  useEffect(() => {
    if (!student) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [student, onClose]);

  if (!student) return null;

  const openOwnedProjects = ownedProjects.filter((p) => p.status === "open" && p.openSpots > 0);

  return (
    <div
      className="modal open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="box" style={{ maxWidth: 460 }}>
        <h3 id="invite-modal-title">Invite {student.name} to a project</h3>
        <p className="modal-sub">
          {student.role} · {student.hoursPerWeek} h/week
        </p>

        {openOwnedProjects.length === 0 ? (
          <>
            <p style={{ color: "var(--muted)", margin: "0 0 18px" }}>
              You don&apos;t have an open project yet. Start a project first so you can
              invite teammates to build your squad.
            </p>
            <div className="modal-actions">
              <Link to="/start-project" className="btn btn-p" onClick={onClose}>
                Start a Project
              </Link>
              <button type="button" className="btn btn-o" onClick={onClose}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <p style={{ color: "var(--muted)", margin: "0 0 12px", fontSize: "0.92rem" }}>
              Choose one of your open projects:
            </p>
            <div className="invite-project-list">
              {openOwnedProjects.map((project) => {
                const existingInvite = project.invites.find(
                  (inv) => inv.student.id === student.id
                );
                const matchingSkills = project.need.filter((sk) =>
                  student.skills.includes(sk)
                );
                const isPending = existingInvite?.status === "pending";
                const isAccepted = existingInvite?.status === "accepted";

                return (
                  <div className="invite-project-row" key={project.id}>
                    <div>
                      <strong>{project.title}</strong>
                      <div className="invite-project-meta">
                        {project.openSpots} open ·{" "}
                        {matchingSkills.length > 0
                          ? `Matches: ${matchingSkills.join(", ")}`
                          : `Needs: ${project.need.join(", ")}`}
                      </div>
                    </div>

                    {isAccepted ? (
                      <span className="status-pill accepted">Joined</span>
                    ) : (
                      <button
                        type="button"
                        className={`btn btn-sm ${isPending ? "btn-done" : "btn-p"}`}
                        onClick={() => onToggleInvite(project.id, student)}
                      >
                        {isPending ? "Invited" : "Send Invite"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="modal-actions" style={{ marginTop: 18 }}>
              <Link to="/my-projects" className="btn btn-o" onClick={onClose}>
                Manage My Projects
              </Link>
              <button type="button" className="btn btn-o" onClick={onClose}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
