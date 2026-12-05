import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { api, getStoredToken, setStoredToken } from "./api";
import { Navbar } from "./components/Navbar";
import { InviteModal } from "./components/InviteModal";
import { Toast } from "./components/Toast";
import { HomePage } from "./pages/HomePage";
import { SignUpPage } from "./pages/SignUpPage";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import { StartProjectPage } from "./pages/StartProjectPage";
import { MyProjectsPage } from "./pages/MyProjectsPage";

const EMPTY_DASHBOARD = {
  ownedProjects: [],
  myJoinRequests: [],
  myInvitations: [],
};

export default function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const [neededSkills, setNeededSkills] = useState(() => new Set(["Python", "NLP"]));
  const [inviteTarget, setInviteTarget] = useState(null);
  const [toastMessage, setToastMessage] = useState("");
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage("");
    }, 2600);
  }, []);

  const applyDashboard = useCallback((data) => {
    setDashboard({
      ownedProjects: data.ownedProjects || [],
      myJoinRequests: data.myJoinRequests || [],
      myInvitations: data.myInvitations || [],
    });
  }, []);

  const refreshDirectory = useCallback(async () => {
    try {
      const [projRes, studRes] = await Promise.all([
        api.getProjects(),
        api.getStudents(),
      ]);
      setProjects(projRes.projects);
      setStudents(studRes.students);
    } catch {
      showToast("Could not connect to local database server.");
    }
  }, [showToast]);

  useEffect(() => {
    refreshDirectory();

    if (getStoredToken()) {
      api
        .getMe()
        .then((res) => {
          setUser(res.user);
          applyDashboard(res);
        })
        .catch(() => {
          setStoredToken(null);
        });
    }

    return () => clearTimeout(toastTimerRef.current);
  }, [refreshDirectory, applyDashboard]);

  const requestStatusByProject = useMemo(() => {
    const map = new Map();
    for (const req of dashboard.myJoinRequests) {
      map.set(req.projectId, req.status);
    }
    return map;
  }, [dashboard.myJoinRequests]);

  const invitedStudentIds = useMemo(() => {
    const ids = new Set();
    for (const proj of dashboard.ownedProjects) {
      for (const inv of proj.invites) {
        if (inv.status === "pending" || inv.status === "accepted") {
          ids.add(inv.student.id);
        }
      }
    }
    return ids;
  }, [dashboard.ownedProjects]);

  const notificationCount = useMemo(() => {
    const incomingRequests = dashboard.ownedProjects.reduce(
      (sum, proj) =>
        sum + proj.requests.filter((r) => r.status === "pending").length,
      0
    );
    const pendingInvites = dashboard.myInvitations.filter(
      (inv) => inv.status === "pending"
    ).length;
    return incomingRequests + pendingInvites;
  }, [dashboard]);

  const handleSignup = async (payload) => {
    const res = await api.signup(payload);
    setStoredToken(res.token);
    setUser(res.user);
    applyDashboard(res);
    await refreshDirectory();
    showToast(`Welcome to CollabU, ${res.user.name}!`);
  };

  const handleLogin = async (payload) => {
    const res = await api.login(payload);
    setStoredToken(res.token);
    setUser(res.user);
    applyDashboard(res);
    showToast(`Welcome back, ${res.user.name}!`);
  };

  const handleSaveProfile = async (payload) => {
    try {
      const res = await api.updateProfile(payload);
      setUser(res.user);
      await refreshDirectory();
      showToast("Profile updated.");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setDashboard(EMPTY_DASHBOARD);
    setInviteTarget(null);
    showToast("Logged out");
    navigate("/");
  };

  const handleCreateProject = async (payload) => {
    const res = await api.createProject(payload);
    applyDashboard(res);
    await refreshDirectory();
    showToast(`Project “${res.project.title}” is live!`);
  };

  const handleToggleProjectStatus = async (projectId, nextStatus) => {
    try {
      const res = await api.updateProject(projectId, { status: nextStatus });
      setProjects(res.projects);
      applyDashboard(res);
      showToast(nextStatus === "open" ? "Project reopened." : "Project closed.");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleUpdateProjectSize = async (projectId, nextMaxMembers) => {
    try {
      const res = await api.updateProject(projectId, { maxMembers: nextMaxMembers });
      setProjects(res.projects);
      applyDashboard(res);
      showToast(`Team size updated to ${nextMaxMembers} members.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleRemoveMember = async (projectId, member) => {
    try {
      const res = await api.removeProjectMember(projectId, member.id);
      setProjects(res.projects);
      applyDashboard(res);
      showToast(`Removed ${member.name} from the team.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggleJoin = async (project) => {
    if (!user) {
      showToast("Sign up or log in to join projects");
      navigate("/signup");
      return;
    }
    try {
      const res = await api.toggleJoin(project.id);
      applyDashboard(res);
      showToast(
        res.joined
          ? `Request sent to ${project.ownerName} for “${project.title}”`
          : `Cancelled request for “${project.title}”`
      );
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleRespondJoinRequest = async (projectId, userId, action) => {
    try {
      const res = await api.respondJoinRequest(projectId, userId, action);
      setProjects(res.projects);
      applyDashboard(res);
      showToast(action === "accept" ? "Teammate accepted!" : "Request declined.");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleOpenInvite = (student) => {
    if (!user) {
      showToast("Sign up or log in to invite teammates to your project");
      navigate("/signup");
      return;
    }
    setInviteTarget(student);
  };

  const handleToggleInvite = async (projectId, student) => {
    try {
      const res = await api.toggleInvite(projectId, student.id);
      applyDashboard(res);
      showToast(
        res.invited
          ? `Invited ${student.name} to your project!`
          : `Cancelled invitation to ${student.name}`
      );
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleRespondInvite = async (projectId, action) => {
    try {
      const res = await api.respondInvite(projectId, action);
      setProjects(res.projects);
      applyDashboard(res);
      showToast(
        action === "accept" ? "You joined the project!" : "Invitation declined."
      );
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleFindTeammatesForProject = (project) => {
    setNeededSkills(new Set(project.need));
    navigate("/#teammates");
    showToast(`Showing teammates matching “${project.title}”`);
  };

  const handleToggleNeededSkill = (skill) => {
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

  const requestedIdsSet = useMemo(
    () => new Set(dashboard.myJoinRequests.map((r) => r.projectId)),
    [dashboard.myJoinRequests]
  );

  return (
    <div className="app-shell">
      <Navbar
        user={user}
        notificationCount={notificationCount}
        onLogout={handleLogout}
      />

      <main>
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                user={user}
                projects={projects}
                students={students}
                requestStatusByProject={requestStatusByProject}
                invitedStudentIds={invitedStudentIds}
                neededSkills={neededSkills}
                onToggleNeededSkill={handleToggleNeededSkill}
                onToggleJoin={handleToggleJoin}
                onOpenInvite={handleOpenInvite}
              />
            }
          />
          <Route path="/signup" element={<SignUpPage onSignup={handleSignup} />} />
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route
            path="/start-project"
            element={
              <StartProjectPage
                user={user}
                onCreateProject={handleCreateProject}
              />
            }
          />
          <Route
            path="/my-projects"
            element={
              <MyProjectsPage
                user={user}
                dashboard={dashboard}
                onToggleProjectStatus={handleToggleProjectStatus}
                onUpdateProjectSize={handleUpdateProjectSize}
                onRemoveMember={handleRemoveMember}
                onRespondJoinRequest={handleRespondJoinRequest}
                onRespondInvite={handleRespondInvite}
                onToggleInvite={handleToggleInvite}
                onFindTeammatesForProject={handleFindTeammatesForProject}
              />
            }
          />
          <Route
            path="/profile"
            element={
              <ProfilePage
                user={user}
                projects={projects}
                students={students}
                requestedIds={requestedIdsSet}
                invitedIds={invitedStudentIds}
                onSaveProfile={handleSaveProfile}
              />
            }
          />
        </Routes>
      </main>

      <footer>© 2026 CollabU · Built for the One Tech Crew Challenge 02</footer>

      <InviteModal
        student={inviteTarget}
        ownedProjects={dashboard.ownedProjects}
        onToggleInvite={handleToggleInvite}
        onClose={() => setInviteTarget(null)}
      />

      <Toast message={toastMessage} />
    </div>
  );
}
