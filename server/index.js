import crypto from "node:crypto";
import http from "node:http";
import { matchTeammatesForProject } from "./aiSearch.js";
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

function normalizeList(input) {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.map((item) => String(item).trim()).filter(Boolean))].slice(0, 15);
}

function slugifyTitle(title) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base || "project"}-${crypto.randomBytes(3).toString("hex")}`;
}

function listAllProjects() {
  const rows = db
    .prepare(`
      SELECT p.*, u.name AS owner_name, u.role AS owner_role
      FROM projects p
      LEFT JOIN users u ON u.id = p.owner_id
      ORDER BY p.created_at DESC
    `)
    .all();
  return rows.map(formatProject);
}

function getDashboardForUser(userId) {
  const ownedRows = db
    .prepare(`
      SELECT p.*, u.name AS owner_name, u.role AS owner_role
      FROM projects p
      LEFT JOIN users u ON u.id = p.owner_id
      WHERE p.owner_id = ?
      ORDER BY p.created_at DESC
    `)
    .all(userId);

  const requestsForProjectStmt = db.prepare(`
    SELECT pr.status, pr.note, pr.created_at, u.*
    FROM project_requests pr
    JOIN users u ON u.id = pr.user_id
    WHERE pr.project_id = ?
    ORDER BY pr.created_at DESC
  `);

  const invitesForProjectStmt = db.prepare(`
    SELECT pi.status, pi.created_at, u.*
    FROM project_invites pi
    JOIN users u ON u.id = pi.to_user_id
    WHERE pi.project_id = ?
    ORDER BY pi.created_at DESC
  `);

  const ownerRow = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
  const ownerPublic = formatPublicUser(ownerRow);

  const ownedProjects = ownedRows.map((row) => {
    const project = formatProject(row);
    const requests = requestsForProjectStmt.all(project.id).map((r) => ({
      status: r.status,
      note: r.note,
      createdAt: r.created_at,
      student: formatPublicUser(r),
    }));
    const invites = invitesForProjectStmt.all(project.id).map((r) => ({
      status: r.status,
      createdAt: r.created_at,
      student: formatPublicUser(r),
    }));

    const seenMemberIds = new Set();
    const members = [];
    if (ownerPublic) {
      seenMemberIds.add(ownerPublic.id);
      members.push({ ...ownerPublic, isOwner: true });
    }
    for (const req of requests) {
      if (req.status === "accepted" && !seenMemberIds.has(req.student.id)) {
        seenMemberIds.add(req.student.id);
        members.push({ ...req.student, isOwner: false });
      }
    }
    for (const inv of invites) {
      if (inv.status === "accepted" && !seenMemberIds.has(inv.student.id)) {
        seenMemberIds.add(inv.student.id);
        members.push({ ...inv.student, isOwner: false });
      }
    }

    return { ...project, members, requests, invites };
  });

  const myJoinRequests = db
    .prepare(`
      SELECT pr.project_id, pr.status, pr.note, pr.created_at,
             p.title, p.field, p.status AS project_status, u.name AS owner_name
      FROM project_requests pr
      JOIN projects p ON p.id = pr.project_id
      LEFT JOIN users u ON u.id = p.owner_id
      WHERE pr.user_id = ?
      ORDER BY pr.created_at DESC
    `)
    .all(userId)
    .map((r) => ({
      projectId: r.project_id,
      title: r.title,
      field: r.field,
      projectStatus: r.project_status,
      ownerName: r.owner_name || "CollabU Student",
      status: r.status,
      note: r.note,
      createdAt: r.created_at,
    }));

  const myInvitations = db
    .prepare(`
      SELECT pi.project_id, pi.status, pi.created_at,
             p.title, p.field, p.description, p.need, p.status AS project_status,
             u.name AS owner_name, u.role AS owner_role
      FROM project_invites pi
      JOIN projects p ON p.id = pi.project_id
      LEFT JOIN users u ON u.id = pi.from_user_id
      WHERE pi.to_user_id = ?
      ORDER BY pi.created_at DESC
    `)
    .all(userId)
    .map((r) => ({
      projectId: r.project_id,
      title: r.title,
      field: r.field,
      description: r.description,
      need: JSON.parse(r.need || "[]"),
      projectStatus: r.project_status,
      ownerName: r.owner_name || "CollabU Student",
      ownerRole: r.owner_role || "",
      status: r.status,
      createdAt: r.created_at,
    }));

  return { ownedProjects, myJoinRequests, myInvitations };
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
    ...getDashboardForUser(user.id),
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

  return sendJson(res, 200, {
    token,
    user,
    ...getDashboardForUser(row.id),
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

async function handleCreateProject(req, res) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return sendJson(res, 401, { error: "Please log in or sign up to start a project." });
  }

  const body = await readJsonBody(req);
  const title = String(body.title || "").trim();
  const field = String(body.field || "").trim();
  const description = String(body.description || "").trim();
  const need = normalizeList(body.need);
  const maxMembers = Math.min(12, Math.max(2, Number(body.maxMembers) || 4));

  if (title.length < 3) {
    return sendJson(res, 400, { error: "Project title must be at least 3 characters." });
  }
  if (!field) {
    return sendJson(res, 400, { error: "Please choose a project field." });
  }
  if (description.length < 10) {
    return sendJson(res, 400, { error: "Write a short description (at least 10 characters)." });
  }
  if (need.length === 0) {
    return sendJson(res, 400, { error: "Select at least one skill your team needs." });
  }

  const id = slugifyTitle(title);
  const openSpots = maxMembers - 1; // Owner takes the first spot
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO projects (id, title, field, description, need, open_spots, max_members, owner_id, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
  `).run(
    id,
    title,
    field,
    description,
    JSON.stringify(need),
    openSpots,
    maxMembers,
    user.id,
    now
  );

  const createdRow = db
    .prepare(`
      SELECT p.*, u.name AS owner_name, u.role AS owner_role
      FROM projects p
      LEFT JOIN users u ON u.id = p.owner_id
      WHERE p.id = ?
    `)
    .get(id);

  return sendJson(res, 201, {
    project: formatProject(createdRow),
    ...getDashboardForUser(user.id),
  });
}

async function handleUpdateProject(req, res, projectId) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(projectId);
  if (!project) {
    return sendJson(res, 404, { error: "Project not found." });
  }
  if (project.owner_id !== user.id) {
    return sendJson(res, 403, { error: "Only the project owner can manage this project." });
  }

  const body = await readJsonBody(req);
  let nextStatus =
    body.status === "open" || body.status === "closed" ? body.status : project.status;
  const nextTitle = body.title ? String(body.title).trim() : project.title;
  const nextField = body.field ? String(body.field).trim() : project.field;
  const nextDesc = body.description ? String(body.description).trim() : project.description;
  const nextNeed = body.need ? normalizeList(body.need) : JSON.parse(project.need);

  const currentJoined = Math.max(1, project.max_members - project.open_spots);
  let nextMaxMembers = project.max_members;
  let nextOpenSpots = project.open_spots;

  if (body.maxMembers !== undefined) {
    const parsedMax = Number(body.maxMembers);
    if (!Number.isInteger(parsedMax) || parsedMax < 2 || parsedMax > 12) {
      return sendJson(res, 400, { error: "Team size must be between 2 and 12 members." });
    }
    if (parsedMax < currentJoined) {
      return sendJson(res, 400, {
        error: `Remove a member before reducing team size below ${currentJoined}.`,
      });
    }
    nextMaxMembers = parsedMax;
    nextOpenSpots = nextMaxMembers - currentJoined;
    if (nextOpenSpots === 0 && nextStatus === "open") {
      nextStatus = "closed";
    } else if (
      nextOpenSpots > 0 &&
      body.status === undefined &&
      project.open_spots === 0 &&
      project.status === "closed"
    ) {
      nextStatus = "open";
    }
  }

  if (nextStatus === "open" && nextOpenSpots <= 0) {
    return sendJson(res, 400, {
      error: "This project is already full. Increase team size or keep it closed.",
    });
  }

  db.prepare(`
    UPDATE projects
    SET status = ?, title = ?, field = ?, description = ?, need = ?, max_members = ?, open_spots = ?
    WHERE id = ?
  `).run(
    nextStatus,
    nextTitle,
    nextField,
    nextDesc,
    JSON.stringify(nextNeed),
    nextMaxMembers,
    nextOpenSpots,
    projectId
  );

  return sendJson(res, 200, {
    projects: listAllProjects(),
    ...getDashboardForUser(user.id),
  });
}

async function handleRemoveProjectMember(req, res, projectId, memberIdRaw) {
  const owner = getAuthenticatedUser(req);
  if (!owner) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(projectId);
  if (!project) {
    return sendJson(res, 404, { error: "Project not found." });
  }
  if (project.owner_id !== owner.id) {
    return sendJson(res, 403, { error: "Only the project owner can remove team members." });
  }

  const memberId = Number(memberIdRaw);
  if (!Number.isInteger(memberId)) {
    return sendJson(res, 400, { error: "Invalid member ID." });
  }
  if (memberId === owner.id) {
    return sendJson(res, 400, { error: "You cannot remove yourself as the project owner." });
  }

  const reqDelete = db
    .prepare("DELETE FROM project_requests WHERE project_id = ? AND user_id = ? AND status = 'accepted'")
    .run(projectId, memberId);
  const invDelete = db
    .prepare("DELETE FROM project_invites WHERE project_id = ? AND to_user_id = ? AND status = 'accepted'")
    .run(projectId, memberId);

  if (reqDelete.changes === 0 && invDelete.changes === 0) {
    return sendJson(res, 404, { error: "Member not found on this team." });
  }

  const nextOpenSpots = Math.min(project.max_members - 1, project.open_spots + 1);
  db.prepare("UPDATE projects SET open_spots = ? WHERE id = ?").run(nextOpenSpots, projectId);

  return sendJson(res, 200, {
    projects: listAllProjects(),
    ...getDashboardForUser(owner.id),
  });
}

async function handleToggleJoin(req, res) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return sendJson(res, 401, { error: "Please log in or sign up to join projects." });
  }

  const body = await readJsonBody(req);
  const projectId = String(body.projectId || "");
  const note = String(body.note || "").trim().slice(0, 200);

  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(projectId);
  if (!project) {
    return sendJson(res, 404, { error: "Project not found." });
  }
  if (project.owner_id === user.id) {
    return sendJson(res, 400, { error: "You own this project." });
  }

  const existing = db
    .prepare("SELECT * FROM project_requests WHERE user_id = ? AND project_id = ?")
    .get(user.id, projectId);

  let joined = false;
  if (existing) {
    if (existing.status === "accepted") {
      return sendJson(res, 400, { error: "You are already a member of this project." });
    }
    db.prepare("DELETE FROM project_requests WHERE user_id = ? AND project_id = ?").run(
      user.id,
      projectId
    );
  } else {
    if (project.status !== "open" || project.open_spots <= 0) {
      return sendJson(res, 400, { error: "This project is currently closed." });
    }
    db.prepare(
      "INSERT INTO project_requests (user_id, project_id, status, note, created_at) VALUES (?, ?, 'pending', ?, ?)"
    ).run(user.id, projectId, note, new Date().toISOString());
    joined = true;
  }

  return sendJson(res, 200, {
    joined,
    ...getDashboardForUser(user.id),
  });
}

async function handleRespondJoinRequest(req, res, projectId) {
  const owner = getAuthenticatedUser(req);
  if (!owner) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(projectId);
  if (!project) {
    return sendJson(res, 404, { error: "Project not found." });
  }
  if (project.owner_id !== owner.id) {
    return sendJson(res, 403, { error: "Only the project owner can respond to requests." });
  }

  const body = await readJsonBody(req);
  const applicantId = Number(body.userId);
  const action = body.action === "accept" ? "accepted" : body.action === "decline" ? "declined" : null;
  if (!Number.isInteger(applicantId) || !action) {
    return sendJson(res, 400, { error: "Valid userId and action (accept/decline) required." });
  }

  const existing = db
    .prepare("SELECT * FROM project_requests WHERE user_id = ? AND project_id = ?")
    .get(applicantId, projectId);
  if (!existing) {
    return sendJson(res, 404, { error: "Join request not found." });
  }
  if (existing.status !== "pending") {
    return sendJson(res, 400, { error: "This request has already been handled." });
  }

  if (action === "accepted") {
    if (project.open_spots <= 0) {
      return sendJson(res, 400, { error: "No open spots left in this project." });
    }
    const nextOpen = Math.max(0, project.open_spots - 1);
    const nextStatus = nextOpen === 0 ? "closed" : project.status;
    db.prepare("UPDATE projects SET open_spots = ?, status = ? WHERE id = ?").run(
      nextOpen,
      nextStatus,
      projectId
    );
  }

  db.prepare("UPDATE project_requests SET status = ? WHERE user_id = ? AND project_id = ?").run(
    action,
    applicantId,
    projectId
  );

  return sendJson(res, 200, {
    projects: listAllProjects(),
    ...getDashboardForUser(owner.id),
  });
}

async function handleSendProjectInvite(req, res) {
  const owner = getAuthenticatedUser(req);
  if (!owner) {
    return sendJson(res, 401, { error: "Please log in or sign up to invite teammates." });
  }

  const body = await readJsonBody(req);
  const projectId = String(body.projectId || "");
  const studentId = Number(body.studentId);

  if (!projectId || !Number.isInteger(studentId)) {
    return sendJson(res, 400, { error: "Please select one of your projects and a student." });
  }
  if (studentId === owner.id) {
    return sendJson(res, 400, { error: "You cannot invite yourself." });
  }

  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(projectId);
  if (!project) {
    return sendJson(res, 404, { error: "Project not found." });
  }
  if (project.owner_id !== owner.id) {
    return sendJson(res, 403, { error: "You can only invite teammates to a project you own." });
  }

  const target = db.prepare("SELECT id FROM users WHERE id = ?").get(studentId);
  if (!target) {
    return sendJson(res, 404, { error: "Student not found." });
  }

  const existing = db
    .prepare("SELECT * FROM project_invites WHERE project_id = ? AND to_user_id = ?")
    .get(projectId, studentId);

  let invited = false;
  if (existing) {
    if (existing.status === "accepted") {
      return sendJson(res, 400, { error: "This student is already on your team." });
    }
    db.prepare("DELETE FROM project_invites WHERE project_id = ? AND to_user_id = ?").run(
      projectId,
      studentId
    );
  } else {
    if (project.status !== "open" || project.open_spots <= 0) {
      return sendJson(res, 400, { error: "Reopen this project before inviting new teammates." });
    }
    db.prepare(`
      INSERT INTO project_invites (project_id, from_user_id, to_user_id, status, created_at)
      VALUES (?, ?, ?, 'pending', ?)
    `).run(projectId, owner.id, studentId, new Date().toISOString());
    invited = true;
  }

  return sendJson(res, 200, {
    invited,
    ...getDashboardForUser(owner.id),
  });
}

async function handleRespondInvite(req, res, projectId) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  const body = await readJsonBody(req);
  const action = body.action === "accept" ? "accepted" : body.action === "decline" ? "declined" : null;
  if (!action) {
    return sendJson(res, 400, { error: "Action (accept/decline) required." });
  }

  const invite = db
    .prepare("SELECT * FROM project_invites WHERE project_id = ? AND to_user_id = ?")
    .get(projectId, user.id);
  if (!invite) {
    return sendJson(res, 404, { error: "Invitation not found." });
  }
  if (invite.status !== "pending") {
    return sendJson(res, 400, { error: "This invitation was already handled." });
  }

  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(projectId);
  if (!project) {
    return sendJson(res, 404, { error: "Project not found." });
  }

  if (action === "accepted") {
    if (project.status !== "open" || project.open_spots <= 0) {
      return sendJson(res, 400, { error: "This project no longer has open spots." });
    }
    const nextOpen = Math.max(0, project.open_spots - 1);
    const nextStatus = nextOpen === 0 ? "closed" : project.status;
    db.prepare("UPDATE projects SET open_spots = ?, status = ? WHERE id = ?").run(
      nextOpen,
      nextStatus,
      projectId
    );
  }

  db.prepare("UPDATE project_invites SET status = ? WHERE project_id = ? AND to_user_id = ?").run(
    action,
    projectId,
    user.id
  );

  return sendJson(res, 200, {
    projects: listAllProjects(),
    ...getDashboardForUser(user.id),
  });
}

async function handleProjectAiMatches(req, res, projectId) {
  const owner = getAuthenticatedUser(req);
  if (!owner) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  const projectRow = db.prepare("SELECT * FROM projects WHERE id = ?").get(projectId);
  if (!projectRow) {
    return sendJson(res, 404, { error: "Project not found." });
  }
  if (projectRow.owner_id !== owner.id) {
    return sendJson(res, 403, { error: "Only the project owner can run AI matching for this project." });
  }

  const body = await readJsonBody(req);
  const query = String(body.query || "").trim();

  const allUsers = db.prepare("SELECT * FROM users ORDER BY id DESC").all();

  const acceptedMemberIds = new Set([
    owner.id,
    ...db
      .prepare("SELECT user_id FROM project_requests WHERE project_id = ? AND status = 'accepted'")
      .all(projectId)
      .map((r) => r.user_id),
    ...db
      .prepare("SELECT to_user_id FROM project_invites WHERE project_id = ? AND status = 'accepted'")
      .all(projectId)
      .map((r) => r.to_user_id),
  ]);

  const currentTeam = allUsers
    .filter((u) => acceptedMemberIds.has(u.id))
    .map((u) => {
      const formatted = formatPublicUser(u);
      return {
        name: formatted.name,
        role: formatted.role,
        skills: formatted.skills,
        isOwner: u.id === owner.id,
      };
    });

  const coveredSkills = [...new Set(currentTeam.flatMap((member) => member.skills))];

  const candidates = allUsers
    .filter((u) => !acceptedMemberIds.has(u.id))
    .map(formatPublicUser);

  const project = formatProject(projectRow);
  const result = await matchTeammatesForProject({
    project,
    query,
    currentTeam,
    coveredSkills,
    candidates,
  });

  const candidateById = new Map(candidates.map((c) => [c.id, c]));
  const enrichedMatches = result.matches
    .filter((m) => candidateById.has(m.studentId))
    .map((m) => ({
      ...m,
      student: candidateById.get(m.studentId),
    }));

  return sendJson(res, 200, {
    mode: result.mode,
    summary: result.summary,
    coveredSkills: result.coveredSkills,
    missingSkills: result.missingSkills,
    matches: enrichedMatches,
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
        ...getDashboardForUser(row.id),
      });
    }

    if (req.method === "PUT" && pathname === "/api/auth/profile") {
      return await handleUpdateProfile(req, res);
    }

    if (req.method === "GET" && pathname === "/api/projects") {
      return sendJson(res, 200, { projects: listAllProjects() });
    }

    if (req.method === "POST" && pathname === "/api/projects") {
      return await handleCreateProject(req, res);
    }

    const projectPatchMatch = pathname.match(/^\/api\/projects\/([^/]+)$/);
    if (req.method === "PATCH" && projectPatchMatch) {
      return await handleUpdateProject(req, res, decodeURIComponent(projectPatchMatch[1]));
    }

    const memberDeleteMatch = pathname.match(/^\/api\/projects\/([^/]+)\/members\/(\d+)$/);
    if (req.method === "DELETE" && memberDeleteMatch) {
      return await handleRemoveProjectMember(
        req,
        res,
        decodeURIComponent(memberDeleteMatch[1]),
        memberDeleteMatch[2]
      );
    }

    if (req.method === "GET" && pathname === "/api/students") {
      const rows = db.prepare("SELECT * FROM users ORDER BY id DESC").all();
      return sendJson(res, 200, { students: rows.map(formatPublicUser) });
    }

    const projectAiMatch = pathname.match(/^\/api\/projects\/([^/]+)\/ai-matches$/);
    if (req.method === "POST" && projectAiMatch) {
      return await handleProjectAiMatches(req, res, decodeURIComponent(projectAiMatch[1]));
    }

    if (req.method === "GET" && pathname === "/api/dashboard") {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return sendJson(res, 401, { error: "Authentication required." });
      }
      return sendJson(res, 200, getDashboardForUser(user.id));
    }

    if (req.method === "POST" && pathname === "/api/requests/join") {
      return await handleToggleJoin(req, res);
    }

    const joinRespondMatch = pathname.match(/^\/api\/requests\/join\/([^/]+)\/respond$/);
    if (req.method === "POST" && joinRespondMatch) {
      return await handleRespondJoinRequest(req, res, decodeURIComponent(joinRespondMatch[1]));
    }

    if (req.method === "POST" && pathname === "/api/invites") {
      return await handleSendProjectInvite(req, res);
    }

    const inviteRespondMatch = pathname.match(/^\/api\/invites\/([^/]+)\/respond$/);
    if (req.method === "POST" && inviteRespondMatch) {
      return await handleRespondInvite(req, res, decodeURIComponent(inviteRespondMatch[1]));
    }

    return sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    const status = err.message === "Invalid JSON" || err.message === "Payload too large" ? 400 : 500;
    return sendJson(res, status, { error: err.message || "Internal server error" });
  }
});

server.listen(PORT, () => {
  console.log(`CollabU local SQLite server running on http://localhost:${PORT}`);
});
