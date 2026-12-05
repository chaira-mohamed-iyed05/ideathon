import { useCallback, useEffect, useRef, useState } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { api, getStoredToken, setStoredToken } from "./api";
import { Navbar } from "./components/Navbar";
import { Toast } from "./components/Toast";
import { HomePage } from "./pages/HomePage";
import { SignUpPage } from "./pages/SignUpPage";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";

export default function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [requestedProjects, setRequestedProjects] = useState(() => new Set());
  const [invitedStudents, setInvitedStudents] = useState(() => new Set());
  const [toastMessage, setToastMessage] = useState("");
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage("");
    }, 2600);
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
          setRequestedProjects(new Set(res.requestedProjectIds || []));
          setInvitedStudents(new Set(res.invitedStudentIds || []));
        })
        .catch(() => {
          setStoredToken(null);
        });
    }

    return () => clearTimeout(toastTimerRef.current);
  }, [refreshDirectory]);

  const handleSignup = async (payload) => {
    const res = await api.signup(payload);
    setStoredToken(res.token);
    setUser(res.user);
    setRequestedProjects(new Set(res.requestedProjectIds || []));
    setInvitedStudents(new Set(res.invitedStudentIds || []));
    await refreshDirectory();
    showToast(`Welcome to TeamUp, ${res.user.name}!`);
  };

  const handleLogin = async (payload) => {
    const res = await api.login(payload);
    setStoredToken(res.token);
    setUser(res.user);
    setRequestedProjects(new Set(res.requestedProjectIds || []));
    setInvitedStudents(new Set(res.invitedStudentIds || []));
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
    setRequestedProjects(new Set());
    setInvitedStudents(new Set());
    showToast("Logged out");
    navigate("/");
  };

  const handleToggleJoin = async (project) => {
    if (!user) {
      showToast("Sign up or log in to join projects");
      navigate("/signup");
      return;
    }
    try {
      const res = await api.toggleJoin(project.id);
      setRequestedProjects(new Set(res.requestedProjectIds));
      showToast(
        res.joined
          ? `Request sent to the team of “${project.title}”`
          : `Cancelled request for “${project.title}”`
      );
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggleInvite = async (student) => {
    if (!user) {
      showToast("Sign up or log in to invite teammates");
      navigate("/signup");
      return;
    }
    try {
      const res = await api.toggleInvite(student.id);
      setInvitedStudents(new Set(res.invitedStudentIds));
      showToast(
        res.invited
          ? `Invitation sent to ${student.name}`
          : `Cancelled invitation to ${student.name}`
      );
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <div className="app-shell">
      <Navbar user={user} onLogout={handleLogout} />

      <main>
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                user={user}
                projects={projects}
                students={students}
                requestedIds={requestedProjects}
                invitedIds={invitedStudents}
                onToggleJoin={handleToggleJoin}
                onToggleInvite={handleToggleInvite}
              />
            }
          />
          <Route path="/signup" element={<SignUpPage onSignup={handleSignup} />} />
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route
            path="/profile"
            element={
              <ProfilePage
                user={user}
                projects={projects}
                students={students}
                requestedIds={requestedProjects}
                invitedIds={invitedStudents}
                onSaveProfile={handleSaveProfile}
              />
            }
          />
        </Routes>
      </main>

      <footer>© 2026 TeamUp · Built for the One Tech Crew Challenge 02</footer>
      <Toast message={toastMessage} />
    </div>
  );
}
