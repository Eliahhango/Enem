import fs from "fs";
import path from "path";
import { OnaDatabase } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "ona-db.json");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function getDefaultOnaDb(): OnaDatabase {
  return {
    user: {
      id: "usr_ona_01",
      displayName: "ONA Member",
      email: "member@ona.world",
      signedIn: true,
    },
    posts: [
      {
        id: "post_01",
        author: "ONA Team",
        content:
          "Welcome to ONA Social — share your thoughts, discover perspectives, and connect across learning, creative work, and commerce.",
        createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      },
    ],
    projects: [
      {
        id: "proj_01",
        title: "Product launch campaign",
        description:
          "Coordinate launch messaging, visual assets, and release milestones.",
        status: "In progress",
        createdAt: new Date(Date.now() - 86400 * 1000 * 2).toISOString(),
      },
      {
        id: "proj_02",
        title: "Seasonal agribusiness plan",
        description:
          "Prepare planting calendar, input budget, and local off-taker outreach.",
        status: "Planning",
        createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
      },
    ],
    listings: [
      {
        id: "mkt_01",
        title: "Seasonal Maize & Irrigation Playbook",
        description:
          "Input budget template, planting calendar, and harvest tracking sheet for smallholders.",
        price: 45000,
        currency: "TZS",
        category: "Agriculture",
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 2).toISOString(),
      },
      {
        id: "mkt_02",
        title: "Digital Brand Kit & Social Templates",
        description:
          "Editable brand guidelines and social media templates for growing businesses.",
        price: 120000,
        currency: "TZS",
        category: "Creative services",
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 3).toISOString(),
      },
      {
        id: "mkt_03",
        title: "Web Application Architecture Review",
        description:
          "Technical review of database schema, security policies, and deployment readiness.",
        price: 250,
        currency: "USD",
        category: "Technology",
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 4).toISOString(),
      },
    ],
    researchNotes: [],
  };
}

export function readOnaDb(): OnaDatabase {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    const initial = getDefaultOnaDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    const defaults = getDefaultOnaDb();
    return {
      ...defaults,
      ...parsed,
      user: { ...defaults.user, ...(parsed.user || {}) },
      posts: Array.isArray(parsed.posts) ? parsed.posts : defaults.posts,
      projects: Array.isArray(parsed.projects)
        ? parsed.projects
        : defaults.projects,
      listings: Array.isArray(parsed.listings)
        ? parsed.listings
        : defaults.listings,
      researchNotes: Array.isArray(parsed.researchNotes)
        ? parsed.researchNotes
        : defaults.researchNotes,
    };
  } catch {
    const initial = getDefaultOnaDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
}

export function writeOnaDb(db: OnaDatabase): OnaDatabase {
  ensureDir();
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  return db;
}
