import http from "node:http";
import { createToken, hashPassword, verifyPassword, verifyToken } from "./auth.js";
import { db, formatAuthUser, formatProject, formatPublicUser } from "./db.js";

const PORT = Number(process.env.PORT) || 3001;
const MAX_BODY_BYTES = 1024 * 64;

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      raw += chunk.toString("utf8");
    });
    req.on("end", () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function getAuthenticatedUser(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  const payload = verifyToken(header.slice(7).trim());
  if (!payload) return null;
  return db.prepare("SELECT * FROM users WHERE id = ?").get(payload.sub) || null;
}

function getUserInteractions(userId) {
  const requestedProjectIds = db
    .prepare("SELECT project_id FROM project_requests WHERE user_id = ?")
    .all(userId)
    .map((row) => row.project_id);

  const invitedStudentIds = db
    .prepare("SELECT to_user_id FROM student_invites WHERE from_user_id = ?")
    .all(userId)
    .map((row) => row.to_user_id);

  return { requestedProjectIds, invitedStudentIds };
}

function normalizeList(input) {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.map((item) => String(item).trim()).filter(Boolean))].slice(0, 15);
}

async function handleSignup(req, res) {
  const body = await readJsonBody(req);
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const university = String(body.university || "").trim();
  const role = String(body.role || "").trim();
  const skills = normalizeList(body.skills);
  const interests = normalizeList(body.interests);
  const bio = String(body.bio || "").trim().slice(0, 280);
  const hoursPerWeek = Math.min(60, Math.max(1, Number(body.hoursPerWeek) || 8));

  if (name.length < 2) {
    return sendJson(res, 400, { error: "Please enter your full name." });
  }
  if (!/\S+@\S+\.\S+/.test(email)) {
    return sendJson(res, 400, { error: "Please enter a valid university email." });
  }
  if (password.length < 8) {
    return sendJson(res, 400, { error: "Password must be at least 8 characters." });
  }
  if (!role) {
    return sendJson(res, 400, { error: "Please select your primary role." });
  }
  if (skills.length === 0) {
    return sendJson(res, 400, { error: "Pick at least one skill so teams can match with you." });
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    return sendJson(res, 409, { error: "An account with this email already exists." });
  }

  const passwordHash = hashPassword(password);
  const now = new Date().toISOString();
  const result = db
    .prepare(`
      INSERT INTO users (name, email, password_hash, university, role, skills, hours_per_week, interests, bio, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      name,
      email,
      passwordHash,
      university,
      role,
      JSON.stringify(skills),
      hoursPerWeek,
      JSON.stringify(interests),
      bio,
      now
    );

  const createdRow = db.prepare("SELECT * FROM users WHERE id = ?").get(result.lastInsertRowid);
  const user = formatAuthUser(createdRow);
  const token = createToken(user);

  return sendJson(res, 201, {
    token,
    user,
    requestedProjectIds: [],
    invitedStudentIds: [],
  });
}

async function handleLogin(req, res) {
  const body = await readJsonBody(req);
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!email || !password) {
    return sendJson(res, 400, { error: "Email and password are required." });
  }

  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!row || !verifyPassword(password, row.password_hash)) {
    return sendJson(res, 401, { error: "Invalid email or password." });
  }

  const user = formatAuthUser(row);
  const token = createToken(user);
  const interactions = getUserInteractions(row.id);

  return sendJson(res, 200, {
    token,
    user,
    ...interactions,
  });
}

async function handleUpdateProfile(req, res) {
  const row = getAuthenticatedUser(req);
  if (!row) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  const body = await readJsonBody(req);
  const name = String(body.name ?? row.name).trim();
  const university = String(body.university ?? row.university).trim();
  const role = String(body.role ?? row.role).trim();
  const skills = body.skills ? normalizeList(body.skills) : JSON.parse(row.skills);
  const interests = body.interests ? normalizeList(body.interests) : JSON.parse(row.interests);
  const bio = String(body.bio ?? row.bio).trim().slice(0, 280);
  const hoursPerWeek = Math.min(
    60,
    Math.max(1, Number(body.hoursPerWeek ?? row.hours_per_week) || 8)
  );

  if (name.length < 2 || !role || skills.length === 0) {
    return sendJson(res, 400, { error: "Name, role, and at least one skill are required." });
  }

  db.prepare(`
    UPDATE users
    SET name = ?, university = ?, role = ?, skills = ?, hours_per_week = ?, interests = ?, bio = ?
    WHERE id = ?
  `).run(
    name,
    university,
    role,
    JSON.stringify(skills),
    hoursPerWeek,
    JSON.stringify(interests),
    bio,
    row.id
  );

  const updated = db.prepare("SELECT * FROM users WHERE id = ?").get(row.id);
  return sendJson(res, 200, { user: formatAuthUser(updated) });
}

async function handleToggleJoin(req, res) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return sendJson(res, 401, { error: "Please log in or sign up to join projects." });
  }

  const { projectId } = await readJsonBody(req);
  const project = db.prepare("SELECT id FROM projects WHERE id = ?").get(String(projectId || ""));
  if (!project) {
    return sendJson(res, 404, { error: "Project not found." });
  }

  const existing = db
    .prepare("SELECT 1 FROM project_requests WHERE user_id = ? AND project_id = ?")
    .get(user.id, project.id);

  let joined = false;
  if (existing) {
    db.prepare("DELETE FROM project_requests WHERE user_id = ? AND project_id = ?").run(
      user.id,
      project.id
    );
  } else {
    db.prepare(
      "INSERT INTO project_requests (user_id, project_id, created_at) VALUES (?, ?, ?)"
    ).run(user.id, project.id, new Date().toISOString());
    joined = true;
  }

  return sendJson(res, 200, {
    joined,
    ...getUserInteractions(user.id),
  });
}

async function handleToggleInvite(req, res) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return sendJson(res, 401, { error: "Please log in or sign up to invite teammates." });
  }

  const studentId = Number((await readJsonBody(req)).studentId);
  if (!Number.isInteger(studentId)) {
    return sendJson(res, 400, { error: "Invalid student ID." });
  }
  if (studentId === user.id) {
    return sendJson(res, 400, { error: "You cannot invite yourself." });
  }

  const target = db.prepare("SELECT id FROM users WHERE id = ?").get(studentId);
  if (!target) {
    return sendJson(res, 404, { error: "Student not found." });
  }

  const existing = db
    .prepare("SELECT 1 FROM student_invites WHERE from_user_id = ? AND to_user_id = ?")
    .get(user.id, studentId);

  let invited = false;
  if (existing) {
    db.prepare("DELETE FROM student_invites WHERE from_user_id = ? AND to_user_id = ?").run(
      user.id,
      studentId
    );
  } else {
    db.prepare(
      "INSERT INTO student_invites (from_user_id, to_user_id, created_at) VALUES (?, ?, ?)"
    ).run(user.id, studentId, new Date().toISOString());
    invited = true;
  }

  return sendJson(res, 200, {
    invited,
    ...getUserInteractions(user.id),
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const { pathname } = url;

  try {
    if (req.method === "GET" && pathname === "/api/health") {
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "POST" && pathname === "/api/auth/signup") {
      return await handleSignup(req, res);
    }

    if (req.method === "POST" && pathname === "/api/auth/login") {
      return await handleLogin(req, res);
    }

    if (req.method === "GET" && pathname === "/api/auth/me") {
      const row = getAuthenticatedUser(req);
      if (!row) {
        return sendJson(res, 401, { error: "Invalid or expired session." });
      }
      return sendJson(res, 200, {
        user: formatAuthUser(row),
        ...getUserInteractions(row.id),
      });
    }

    if (req.method === "PUT" && pathname === "/api/auth/profile") {
      return await handleUpdateProfile(req, res);
    }

    if (req.method === "GET" && pathname === "/api/projects") {
      const rows = db.prepare("SELECT * FROM projects ORDER BY created_at DESC").all();
      return sendJson(res, 200, { projects: rows.map(formatProject) });
    }

    if (req.method === "GET" && pathname === "/api/students") {
      const rows = db.prepare("SELECT * FROM users ORDER BY id DESC").all();
      return sendJson(res, 200, { students: rows.map(formatPublicUser) });
    }

    if (req.method === "POST" && pathname === "/api/requests/join") {
      return await handleToggleJoin(req, res);
    }

    if (req.method === "POST" && pathname === "/api/requests/invite") {
      return await handleToggleInvite(req, res);
    }

    return sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    const status = err.message === "Invalid JSON" || err.message === "Payload too large" ? 400 : 500;
    return sendJson(res, status, { error: err.message || "Internal server error" });
  }
});

server.listen(PORT, () => {
  console.log(`TeamUp local SQLite server running on http://localhost:${PORT}`);
});
