import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./auth.js";

const DATA_DIR = path.resolve("server", "data");
const DB_PATH = path.join(DATA_DIR, "teamup.db");

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    university TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL,
    skills TEXT NOT NULL,
    hours_per_week INTEGER NOT NULL DEFAULT 8,
    interests TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    field TEXT NOT NULL,
    description TEXT NOT NULL,
    need TEXT NOT NULL,
    open_spots INTEGER NOT NULL,
    max_members INTEGER NOT NULL,
    owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS project_requests (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, project_id)
  );

  CREATE TABLE IF NOT EXISTS project_invites (
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    from_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    PRIMARY KEY (project_id, to_user_id)
  );
`);

function ensureColumn(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  if (!columns.includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn("projects", "status", "TEXT NOT NULL DEFAULT 'open'");
ensureColumn("project_requests", "status", "TEXT NOT NULL DEFAULT 'pending'");
ensureColumn("project_requests", "note", "TEXT NOT NULL DEFAULT ''");

const SEED_STUDENTS = [
  {
    name: "Sara L.",
    email: "sara.l@univ-batna2.dz",
    university: "University of Batna 2",
    role: "AI Engineer",
    skills: ["Python", "NLP", "PyTorch", "Data"],
    hoursPerWeek: 10,
    interests: ["AI", "Hackathons"],
    bio: "Building practical NLP tools and competing in national hackathons.",
  },
  {
    name: "Yacine B.",
    email: "yacine.b@univ-batna2.dz",
    university: "University of Batna 2",
    role: "Embedded Developer",
    skills: ["Electronics", "IoT", "Arduino", "C++"],
    hoursPerWeek: 8,
    interests: ["Robotics"],
    bio: "Passionate about smart sensors, robotics, and low-power hardware.",
  },
  {
    name: "Imane K.",
    email: "imane.k@univ-batna2.dz",
    university: "University of Batna 2",
    role: "UI/UX Designer",
    skills: ["UI/UX", "Design", "Web"],
    hoursPerWeek: 12,
    interests: ["Startups", "Apps"],
    bio: "Designing clean interfaces and interactive prototypes in Figma.",
  },
  {
    name: "Nassim R.",
    email: "nassim.r@univ-batna2.dz",
    university: "University of Batna 2",
    role: "Mobile Developer",
    skills: ["Flutter", "Firebase", "Web"],
    hoursPerWeek: 15,
    interests: ["Apps", "Education"],
    bio: "Cross-platform mobile apps focused on campus life and EdTech.",
  },
  {
    name: "Lina M.",
    email: "lina.m@univ-batna2.dz",
    university: "University of Batna 2",
    role: "Business Student",
    skills: ["Marketing", "Finance", "Research"],
    hoursPerWeek: 6,
    interests: ["Startups", "Innovation"],
    bio: "Turning technical prototypes into viable startup pitches and models.",
  },
  {
    name: "Omar T.",
    email: "omar.t@univ-batna2.dz",
    university: "University of Batna 2",
    role: "Data Scientist",
    skills: ["Python", "Data", "Research", "PyTorch"],
    hoursPerWeek: 9,
    interests: ["AI", "Research"],
    bio: "Focused on computer vision, health datasets, and reproducible ML.",
  },
];

const SEED_PROJECTS = [
  {
    id: "smart-campus-assistant",
    title: "Smart Campus Assistant",
    field: "AI",
    description: "A multilingual chatbot that answers student questions about timetables and services.",
    need: ["NLP", "Python", "UI/UX"],
    openSpots: 2,
    maxMembers: 5,
    ownerEmail: "sara.l@univ-batna2.dz",
  },
  {
    id: "solar-weather-station",
    title: "Solar-Powered Weather Station",
    field: "Robotics",
    description: "Low-cost sensor station for greenhouse monitoring with a live dashboard.",
    need: ["Electronics", "IoT", "Web"],
    openSpots: 3,
    maxMembers: 4,
    ownerEmail: "yacine.b@univ-batna2.dz",
  },
  {
    id: "studybuddy-mobile-app",
    title: "StudyBuddy Mobile App",
    field: "Software",
    description: "Peer tutoring marketplace with scheduling and in-app chat.",
    need: ["Flutter", "Firebase", "Design"],
    openSpots: 2,
    maxMembers: 4,
    ownerEmail: "nassim.r@univ-batna2.dz",
  },
  {
    id: "green-startup-pitch",
    title: "Green Startup Pitch",
    field: "Business",
    description: "Business model and pitch for a recycling-as-a-service venture.",
    need: ["Marketing", "Finance", "Design"],
    openSpots: 2,
    maxMembers: 3,
    ownerEmail: "lina.m@univ-batna2.dz",
  },
  {
    id: "medical-image-classifier",
    title: "Medical Image Classifier",
    field: "AI",
    description: "CNN to flag fractures on X-rays, built for a hackathon.",
    need: ["PyTorch", "Data", "Research"],
    openSpots: 2,
    maxMembers: 4,
    ownerEmail: "omar.t@univ-batna2.dz",
  },
  {
    id: "line-following-rescue-robot",
    title: "Line-Following Rescue Robot",
    field: "Robotics",
    description: "Autonomous robot for a national robotics cup.",
    need: ["Arduino", "C++", "Mechanics"],
    openSpots: 3,
    maxMembers: 5,
    ownerEmail: "yacine.b@univ-batna2.dz",
  },
];

function seedInitialData() {
  const userCount = db.prepare("SELECT COUNT(*) AS count FROM users").get().count;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, university, role, skills, hours_per_week, interests, bio, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const demoHash = hashPassword("teamup2026");
    const now = new Date().toISOString();

    for (const student of SEED_STUDENTS) {
      insertUser.run(
        student.name,
        student.email,
        demoHash,
        student.university,
        student.role,
        JSON.stringify(student.skills),
        student.hoursPerWeek,
        JSON.stringify(student.interests),
        student.bio,
        now
      );
    }
  }

  const getUserByEmail = db.prepare("SELECT id FROM users WHERE email = ?");
  const projectCount = db.prepare("SELECT COUNT(*) AS count FROM projects").get().count;
  if (projectCount === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (id, title, field, description, need, open_spots, max_members, owner_id, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
    `);
    const now = new Date().toISOString();

    for (const project of SEED_PROJECTS) {
      const owner = getUserByEmail.get(project.ownerEmail);
      insertProject.run(
        project.id,
        project.title,
        project.field,
        project.description,
        JSON.stringify(project.need),
        project.openSpots,
        project.maxMembers,
        owner?.id ?? null,
        now
      );
    }
  } else {
    // Backfill owner_id on existing seeded projects if null
    const assignOwner = db.prepare(
      "UPDATE projects SET owner_id = ? WHERE id = ? AND owner_id IS NULL"
    );
    for (const project of SEED_PROJECTS) {
      const owner = getUserByEmail.get(project.ownerEmail);
      if (owner) {
        assignOwner.run(owner.id, project.id);
      }
    }
  }
}

seedInitialData();

function parseJsonArray(raw) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function formatPublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    university: row.university,
    role: row.role,
    skills: parseJsonArray(row.skills),
    hoursPerWeek: row.hours_per_week,
    interests: parseJsonArray(row.interests),
    bio: row.bio,
    createdAt: row.created_at,
  };
}

export function formatAuthUser(row) {
  if (!row) return null;
  return {
    ...formatPublicUser(row),
    email: row.email,
  };
}

export function formatProject(row) {
  return {
    id: row.id,
    title: row.title,
    field: row.field,
    description: row.description,
    need: parseJsonArray(row.need),
    openSpots: row.open_spots,
    maxMembers: row.max_members,
    ownerId: row.owner_id,
    ownerName: row.owner_name || "CollabU Student",
    ownerRole: row.owner_role || "",
    status: row.status || "open",
    createdAt: row.created_at,
  };
}
