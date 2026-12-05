const TOKEN_KEY = "teamup_token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}

export const api = {
  getProjects: () => request("/projects"),
  getStudents: () => request("/students"),
  aiMatchForProject: (projectId, query = "") =>
    request(`/projects/${encodeURIComponent(projectId)}/ai-matches`, {
      method: "POST",
      body: JSON.stringify({ query }),
    }),
  getMe: () => request("/auth/me"),
  getDashboard: () => request("/dashboard"),
  signup: (payload) =>
    request("/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProfile: (payload) =>
    request("/auth/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  createProject: (payload) =>
    request("/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProject: (projectId, payload) =>
    request(`/projects/${encodeURIComponent(projectId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  removeProjectMember: (projectId, userId) =>
    request(`/projects/${encodeURIComponent(projectId)}/members/${userId}`, {
      method: "DELETE",
    }),
  toggleJoin: (projectId, note = "") =>
    request("/requests/join", {
      method: "POST",
      body: JSON.stringify({ projectId, note }),
    }),
  respondJoinRequest: (projectId, userId, action) =>
    request(`/requests/join/${encodeURIComponent(projectId)}/respond`, {
      method: "POST",
      body: JSON.stringify({ userId, action }),
    }),
  toggleInvite: (projectId, studentId) =>
    request("/invites", {
      method: "POST",
      body: JSON.stringify({ projectId, studentId }),
    }),
  respondInvite: (projectId, action) =>
    request(`/invites/${encodeURIComponent(projectId)}/respond`, {
      method: "POST",
      body: JSON.stringify({ action }),
    }),
};
