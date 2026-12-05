import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

const ENV_PATH = path.resolve(".env");

function getGeminiApiKey() {
  if (process.env.GEMINI_API_KEY) {
    return process.env.GEMINI_API_KEY.trim();
  }
  if (!fs.existsSync(ENV_PATH)) return "";
  const lines = fs.readFileSync(ENV_PATH, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (key === "GEMINI_API_KEY" && val) {
      return val;
    }
  }
  return "";
}

const CONCEPT_MAP = [
  {
    triggers: ["mobile", "app", "apps", "android", "ios", "flutter", "tutoring"],
    skills: ["Flutter", "Firebase", "UI/UX", "Design"],
    roles: ["Mobile Developer", "UI/UX Designer"],
    interests: ["Apps"],
  },
  {
    triggers: ["ui", "ux", "ui/ux", "figma", "design", "designer", "interface", "prototype"],
    skills: ["UI/UX", "Design", "Web", "React"],
    roles: ["UI/UX Designer", "Full-Stack Developer"],
    interests: ["Apps", "Startups"],
  },
  {
    triggers: ["web", "website", "e commerce", "ecommerce", "marketplace", "platform", "dashboard", "frontend", "backend", "fullstack", "react"],
    skills: ["Web", "React", "UI/UX", "Firebase", "Marketing"],
    roles: ["Full-Stack Developer", "UI/UX Designer"],
    interests: ["Apps", "Startups"],
  },
  {
    triggers: ["ai", "ml", "machine learning", "deep learning", "nlp", "chatbot", "vision", "x-ray", "classifier", "cnn", "data", "pytorch"],
    skills: ["Python", "NLP", "PyTorch", "Data", "Research", "UI/UX"],
    roles: ["AI Engineer", "Data Scientist"],
    interests: ["AI", "Research"],
  },
  {
    triggers: ["robot", "robotics", "hardware", "iot", "sensor", "weather", "solar", "arduino", "embedded", "electronics", "c++"],
    skills: ["Electronics", "IoT", "Arduino", "C++", "Mechanics", "Web"],
    roles: ["Embedded Developer"],
    interests: ["Robotics"],
  },
  {
    triggers: ["business", "startup", "startups", "pitch", "marketing", "finance", "strategy", "commerce", "store", "shop"],
    skills: ["Marketing", "Finance", "Research", "Design"],
    roles: ["Business Student"],
    interests: ["Startups", "Innovation"],
  },
];

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description: "A concise 1-sentence summary of what the current team covers and what is missing to finish the project.",
    },
    coveredSkills: {
      type: "array",
      items: { type: "string" },
      description: "Key skills already covered by the current team (owner + accepted members).",
    },
    missingSkills: {
      type: "array",
      items: { type: "string" },
      description: "Skills/roles estimated from the project title, field, description, and listed needs that the current team does NOT have yet (including important skills the owner forgot to list).",
    },
    matches: {
      type: "array",
      description: "Best matching candidates ordered from strongest gap-filler to weakest.",
      items: {
        type: "object",
        properties: {
          studentId: { type: "integer", description: "Exact numeric id of the candidate." },
          score: { type: "integer", description: "Fit score from 0 to 100." },
          fillsGaps: {
            type: "array",
            items: { type: "string" },
            description: "Which missing skills this candidate covers.",
          },
          reason: {
            type: "string",
            description: "One crisp sentence explaining which missing gap this student fills for the project.",
          },
        },
        required: ["studentId", "score", "fillsGaps", "reason"],
      },
    },
  },
  required: ["summary", "coveredSkills", "missingSkills", "matches"],
};

function parseMinHours(query) {
  const match = query.match(/(?:at least|min(?:imum)?|>=?|over|more than)?\s*(\d{1,2})\s*\+?\s*(?:h|hr|hrs|hour|hours)/i);
  return match ? Number(match[1]) : null;
}

function runLocalProjectMatch({
  project,
  query,
  coveredSkills = [],
  candidates = [],
}) {
  const combinedText = `${project.title} ${project.field} ${project.description} ${query}`.toLowerCase();
  const minHours = parseMinHours(query.toLowerCase());
  const coveredSet = new Set(coveredSkills.map((s) => s.toLowerCase()));

  const estimatedNeeded = new Set(project.need);
  const targetRoles = new Set();
  const targetInterests = new Set();

  for (const concept of CONCEPT_MAP) {
    if (concept.triggers.some((t) => combinedText.includes(t))) {
      concept.skills.slice(0, 4).forEach((s) => estimatedNeeded.add(s));
      concept.roles.forEach((r) => targetRoles.add(r));
      concept.interests.forEach((i) => targetInterests.add(i));
    }
  }

  const missingSkills = [...estimatedNeeded].filter(
    (skill) => !coveredSet.has(skill.toLowerCase())
  );
  const missingSet = new Set(missingSkills.map((s) => s.toLowerCase()));

  const queryTokens = query
    .toLowerCase()
    .split(/[^a-z0-9/+]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const matches = candidates
    .map((student) => {
      let score = 0;
      const reasons = [];

      const fillsGaps = student.skills.filter((sk) =>
        missingSet.has(sk.toLowerCase())
      );
      const queryMatches = student.skills.filter(
        (sk) =>
          !missingSet.has(sk.toLowerCase()) &&
          queryTokens.some((tok) => sk.toLowerCase().includes(tok))
      );

      if (fillsGaps.length > 0) {
        score += Math.min(68, fillsGaps.length * 26);
        reasons.push(`fills missing ${fillsGaps.slice(0, 3).join(" & ")}`);
      } else if (queryMatches.length > 0) {
        score += Math.min(35, queryMatches.length * 15);
        reasons.push(`matches ${queryMatches.slice(0, 2).join(" & ")}`);
      }

      if (
        targetRoles.has(student.role) ||
        queryTokens.some((tok) => student.role.toLowerCase().includes(tok))
      ) {
        score += 14;
      }

      const matchingInterests = student.interests.filter(
        (i) =>
          targetInterests.has(i) ||
          i.toLowerCase() === project.field.toLowerCase() ||
          queryTokens.some((tok) => i.toLowerCase().includes(tok))
      );
      if (matchingInterests.length > 0) {
        score += 10;
        reasons.push(`interested in ${matchingInterests.join(" & ")}`);
      }

      if (minHours !== null) {
        if (student.hoursPerWeek >= minHours) {
          score += 14;
          reasons.push(`available ${student.hoursPerWeek} h/week`);
        } else {
          score -= 22;
        }
      } else if (student.hoursPerWeek >= 8) {
        score += 6;
      }

      const finalScore = Math.max(0, Math.min(99, score));
      const reason =
        reasons.length > 0
          ? `Helps finish “${project.title}”: ${reasons.join(" · ")}.`
          : `${student.role} with ${student.hoursPerWeek} h/week availability.`;

      return {
        studentId: student.id,
        score: finalScore,
        fillsGaps,
        reason,
      };
    })
    .filter((m) => m.score >= 15)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const summary =
    missingSkills.length > 0
      ? `Your team already covers ${coveredSkills.length ? coveredSkills.join(", ") : "core leadership"}; you still need ${missingSkills.slice(0, 5).join(", ")} to complete “${project.title}”.`
      : `Your team covers the listed skills for “${project.title}”—showing complementary candidates.`;

  return {
    mode: "local",
    summary,
    coveredSkills,
    missingSkills: missingSkills.slice(0, 6),
    matches,
  };
}

export async function matchTeammatesForProject({
  project,
  query = "",
  currentTeam = [],
  coveredSkills = [],
  candidates = [],
}) {
  const cleanQuery = String(query || "").trim();
  const apiKey = getGeminiApiKey();

  if (candidates.length === 0) {
    return {
      mode: apiKey ? "gemini" : "local",
      summary: "No remaining candidates available to invite.",
      coveredSkills,
      missingSkills: [],
      matches: [],
    };
  }

  if (!apiKey) {
    return runLocalProjectMatch({ project, query: cleanQuery, coveredSkills, candidates });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const candidateData = candidates.map((s) => ({
      id: s.id,
      name: s.name,
      role: s.role,
      skills: s.skills,
      hoursPerWeek: s.hoursPerWeek,
      interests: s.interests,
      bio: s.bio,
    }));

    const prompt = [
      "You are an expert startup & hackathon team-building advisor for CollabU.",
      "Analyze this project's FULL description, field, title, and what the CURRENT TEAM already knows, then find what is MISSING to actually finish and launch the project.",
      "",
      "CRITICAL INSTRUCTIONS:",
      "1. Read the project title, field, and description carefully. Estimate ALL key skills/roles needed to finish and ship this project—EVEN IF the owner forgot to include them in listedNeededSkills (for example, an e-commerce site needs UI/UX, Web/Frontend, Backend/Database, and Marketing/Business even if the owner only listed 1-2 skills).",
      "2. Compare against the CURRENT TEAM (owner + accepted members) and their coveredSkills.",
      "3. Put what the team already has into coveredSkills, and put what is STILL MISSING (not covered by the current team) into missingSkills (3 to 6 concise skill tags).",
      "4. Recommend up to 4 candidates who best fill those missingSkills (and respect any owner extra preference). Avoid recommending candidates who only duplicate skills the team already has unless no better gap-filler exists.",
      "5. Use ONLY studentId values present in the candidate list. Write a crisp 1-sentence reason explaining which missing gap each candidate fills.",
      "",
      `Project: ${JSON.stringify({
        title: project.title,
        field: project.field,
        description: project.description,
        listedNeededSkills: project.need,
        openSpots: project.openSpots,
      })}`,
      `Current team (${currentTeam.length} member(s)): ${JSON.stringify(currentTeam)}`,
      `Current team coveredSkills: ${JSON.stringify(coveredSkills)}`,
      `Owner extra preference: ${cleanQuery || "(none)"}`,
      `Candidates: ${JSON.stringify(candidateData)}`,
    ].join("\n");

    const interaction = await ai.interactions.create({
      model: "gemini-3.5-flash-lite",
      store: false,
      input: prompt,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: RESPONSE_SCHEMA,
      },
    });

    const parsed = JSON.parse(interaction.output_text || "{}");
    const validIds = new Set(candidates.map((s) => s.id));
    const safeMatches = (Array.isArray(parsed.matches) ? parsed.matches : [])
      .filter((m) => validIds.has(Number(m.studentId)))
      .map((m) => ({
        studentId: Number(m.studentId),
        score: Math.max(0, Math.min(100, Number(m.score) || 75)),
        fillsGaps: Array.isArray(m.fillsGaps)
          ? m.fillsGaps.map((g) => String(g).trim()).filter(Boolean)
          : [],
        reason: String(m.reason || "").trim(),
      }))
      .filter((m) => m.reason.length > 0)
      .sort((a, b) => b.score - a.score);

    const parsedCovered = Array.isArray(parsed.coveredSkills) && parsed.coveredSkills.length
      ? parsed.coveredSkills.map((s) => String(s).trim()).filter(Boolean)
      : coveredSkills;
    const parsedMissing = Array.isArray(parsed.missingSkills)
      ? parsed.missingSkills.map((s) => String(s).trim()).filter(Boolean)
      : [];

    return {
      mode: "gemini",
      summary: String(parsed.summary || `Gap analysis for “${project.title}”`),
      coveredSkills: parsedCovered,
      missingSkills: parsedMissing,
      matches: safeMatches,
    };
  } catch (err) {
    console.warn("Gemini AI project match fallback activated:", err.message);
    return runLocalProjectMatch({ project, query: cleanQuery, coveredSkills, candidates });
  }
}
