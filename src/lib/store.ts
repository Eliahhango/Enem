import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { EnemDatabase } from "./types";

const globalForEnem = globalThis as unknown as {
  __enemMemoryDb?: EnemDatabase;
  __enemDataDir?: string;
};

export function resolveDataDir(): string {
  if (globalForEnem.__enemDataDir) return globalForEnem.__enemDataDir;
  const primary = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(primary)) fs.mkdirSync(primary, { recursive: true });
    fs.accessSync(primary, fs.constants.W_OK);
    globalForEnem.__enemDataDir = primary;
    return primary;
  } catch {
    const fallback = path.join(os.tmpdir(), "enem-data");
    try {
      if (!fs.existsSync(fallback)) fs.mkdirSync(fallback, { recursive: true });
    } catch {
      // In-memory fallback still works
    }
    globalForEnem.__enemDataDir = fallback;
    return fallback;
  }
}

function getDbPath(): string {
  return path.join(resolveDataDir(), "enem-db.json");
}

function getUploadsDir(): string {
  const dir = path.join(resolveDataDir(), "uploads");
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  } catch {
    // ignore
  }
  return dir;
}

export function getUploadFilePath(fileId: string): string {
  const safe = fileId.replace(/[^a-zA-Z0-9._-]/g, "_");
  return path.join(getUploadsDir(), safe);
}

export function getDefaultEnemDb(): EnemDatabase {
  const isLocalDemo =
    process.env.NODE_ENV !== "production" ||
    process.env.ENEM_SEED_DEMO === "true";

  if (!isLocalDemo) {
    return {
      user: {
        id: "",
        displayName: "Guest",
        email: "",
        signedIn: false,
      },
      accounts: [],
      sessions: {},
      events: [],
      projects: [],
      chats: [],
      posts: [],
      listings: [],
      orders: [],
      researchNotes: [],
      offerings: [],
      contracts: [],
      powCards: [],
      retainers: [],
      ledgerTransactions: [],
      ledgerEntries: [],
      movieStreams: {},
    };
  }

  const defaultSalt = "enem_demo_salt_v1";
  const defaultHash = `${defaultSalt}:${crypto
    .scryptSync("enem-demo-2026", defaultSalt, 64)
    .toString("hex")}`;

  return {
    user: {
      id: "usr_enem_01",
      displayName: "ENEM Member",
      email: "member@enem.space",
      signedIn: false,
      role: "Creator",
      handle: "enem_member",
      trustTier: "tier_1_verified",
      kycStatus: "verified",
    },
    accounts: [
      {
        id: "usr_enem_01",
        displayName: "ENEM Member",
        email: "member@enem.space",
        passwordHash: defaultHash,
        role: "Creator",
        handle: "enem_member",
        headline: "Full-Stack Builder & Media Producer",
        trustTier: "tier_1_verified",
        kycStatus: "verified",
        createdAt: new Date(Date.now() - 86400 * 1000 * 14).toISOString(),
      },
    ],
    sessions: {},
    events: [
      {
        id: "evt_01",
        userId: "usr_enem_01",
        title: "East Africa Creators Live Stream",
        description:
          "Keynote broadcast with multi-camera studio routing and live audience Q&A.",
        category: "Broadcast",
        status: "Live",
        scheduledFor: "Today · 19:00 EAT",
        locationOrStream: "ENEM Studio A · Channel #live",
        attendeesCount: 412,
        createdAt: new Date(Date.now() - 86400 * 1000 * 2).toISOString(),
      },
      {
        id: "evt_02",
        userId: "usr_enem_01",
        title: "ENEM Marketplace Partner Briefing",
        description:
          "Onboarding session for digital product creators and regional commerce partners.",
        category: "Launch",
        status: "Scheduled",
        scheduledFor: "Thu · 14:00 EAT",
        locationOrStream: "Virtual Stage 2",
        attendeesCount: 128,
        createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
      },
      {
        id: "evt_03",
        userId: "usr_enem_01",
        title: "Applied AI Research Workshop",
        description:
          "Hands-on evaluation workflow review for independent analysts.",
        category: "Workshop",
        status: "Completed",
        scheduledFor: "Last Mon · 16:00 EAT",
        locationOrStream: "Intelligence Lab",
        attendeesCount: 86,
        createdAt: new Date(Date.now() - 86400 * 1000 * 5).toISOString(),
      },
    ],
    projects: [
      {
        id: "proj_01",
        userId: "usr_enem_01",
        title: "East Africa Creators Live Summit",
        description:
          "Multi-camera live broadcast covering agri-tech, AI tooling, and digital commerce.",
        category: "Live Streaming",
        status: "In progress",
        durationOrSchedule: "Live · Fri 19:00 EAT",
        createdAt: new Date(Date.now() - 86400 * 1000 * 2).toISOString(),
      },
      {
        id: "proj_02",
        title: "Coastal Horizons — Feature Documentary",
        description:
          "4K cinema production exploring coastal innovation and sustainable fisheries.",
        category: "Movies",
        status: "Review",
        durationOrSchedule: "1h 42m · 4K Master",
        createdAt: new Date(Date.now() - 86400 * 1000 * 3).toISOString(),
      },
      {
        id: "proj_03",
        title: "Dar Premier League Matchday Highlights",
        description:
          "Real-time matchday clipping, tactical telestration, and post-match studio breakdown.",
        category: "Sports",
        status: "In progress",
        durationOrSchedule: "Matchday Live",
        createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
      },
      {
        id: "proj_04",
        title: "Swahili STEM Adventures (Ages 6–11)",
        description:
          "Interactive animated episodes teaching science, nature, and problem-solving for kids.",
        category: "Kids",
        status: "Completed",
        durationOrSchedule: "12 Episodes",
        createdAt: new Date(Date.now() - 86400 * 1000 * 5).toISOString(),
      },
    ],
    chats: [
      {
        id: "chat_enem_official",
        name: "ENEM Announcements",
        handle: "@enem_official",
        type: "channel",
        membersCount: 1420,
        description: "Official ENEM platform updates, Studio premieres, and Marketplace drops.",
        pinnedText: "Welcome to ENEM — use Channels for broadcasts, Groups for teams, and Communities for topic hubs.",
        unread: 1,
        messages: [
          {
            id: "msg_1",
            sender: "ENEM Announcements",
            isMe: false,
            text: "New in ENEM Studios: Live Streaming, Movies, Sports, and Kids production pipelines are now live.",
            attachment: null,
            reactions: 18,
            createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
          },
        ],
      },
      {
        id: "chat_studios_team",
        name: "Studios Production Group",
        handle: "@studios_prod",
        type: "group",
        membersCount: 24,
        description: "Directors, editors, and broadcast engineers coordinating live & film releases.",
        pinnedText: "Upload final cut previews or scripts directly in this group.",
        unread: 2,
        messages: [
          {
            id: "msg_2",
            sender: "Zuri M.",
            isMe: false,
            text: "Color grade for Coastal Horizons reel 2 is ready for review.",
            attachment: null,
            reactions: 4,
            createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
          },
          {
            id: "msg_3",
            sender: "ENEM Member",
            isMe: true,
            text: "Looking great — let's lock audio mix by 17:00 EAT.",
            attachment: null,
            reactions: 2,
            createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          },
        ],
      },
      {
        id: "chat_agri_comm",
        name: "Agripreneurs Community",
        handle: "@agri_community",
        type: "community",
        membersCount: 386,
        description: "Farmers, agronomists, and buyers sharing seasonal prices and irrigation tips.",
        pinnedText: null,
        unread: 0,
        messages: [
          {
            id: "msg_4",
            sender: "Juma K.",
            isMe: false,
            text: "Anyone comparing drip-kit suppliers in Morogoro this season?",
            attachment: null,
            reactions: 7,
            createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
          },
        ],
      },
      {
        id: "chat_dm_zuri",
        name: "Zuri M.",
        handle: "@zuri",
        type: "direct",
        membersCount: 2,
        description: "Direct message",
        pinnedText: null,
        unread: 0,
        messages: [
          {
            id: "msg_5",
            sender: "Zuri M.",
            isMe: false,
            text: "Sent over the Marketplace product photography specs.",
            attachment: null,
            reactions: 1,
            createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
          },
        ],
      },
    ],
    posts: [
      {
        id: "post_01",
        author: "ENEM Announcements",
        authorHandle: "@enem_official",
        kind: "post",
        caption:
          "Welcome to ENEM Social Feeds — share updates, attach real media files, and collaborate across channels.",
        attachment: null,
        likes: 14,
        comments: [
          {
            id: "cmt_01",
            author: "ENEM Member",
            text: "Clean feed and Telegram channels in one place.",
            createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          },
        ],
        createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      },
      {
        id: "reel_01",
        author: "ENEM Studios",
        authorHandle: "@enem_studios",
        kind: "reel",
        caption:
          "Behind the scenes: 4K multi-camera live broadcast setup for Friday's Creators Summit.",
        attachment: null,
        likes: 29,
        comments: [],
        createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
      },
    ],
    listings: [
      {
        id: "mkt_01",
        title: "ENEM Studio Pro Suite",
        tagline: "End-to-end production & live broadcast toolkit.",
        description:
          "Complete production templates, broadcast overlays, and cloud workflow blueprints for modern media teams.",
        price: 250,
        currency: "USD",
        category: "Technology",
        specs: ["4K Broadcast Overlays", "Multi-Cam Cue Sheets", "Team Ready"],
        featured: true,
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 2).toISOString(),
      },
      {
        id: "mkt_02",
        title: "Seasonal Maize & Irrigation Playbook",
        tagline: "Precision planning for 1–10 acre farms.",
        description:
          "Input budget template, planting calendar, and harvest tracking sheet built for modern smallholders.",
        price: 35,
        currency: "USD",
        category: "Agriculture",
        specs: ["USD Margin Model", "Drip Schedule", "Off-taker Template"],
        featured: false,
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 3).toISOString(),
      },
      {
        id: "mkt_03",
        title: "Digital Brand Kit & Motion System",
        tagline: "Designed for creators and emerging brands.",
        description:
          "Editable brand guidelines, typography scales, and social templates for growing businesses.",
        price: 75,
        currency: "USD",
        category: "Creative services",
        specs: ["40+ Components", "Dark & Light", "Vector Assets"],
        featured: false,
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 4).toISOString(),
      },
      {
        id: "mkt_04",
        title: "Applied AI & Research Curriculum",
        tagline: "Self-paced mastery for builders and students.",
        description:
          "Structured 8-week learning track covering practical research, data modeling, and product execution.",
        price: 85,
        currency: "USD",
        category: "Education",
        specs: ["8 Weekly Modules", "Case Studies", "Certificate Ready"],
        featured: false,
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 5).toISOString(),
      },
    ],
    orders: [],
    researchNotes: [],
    offerings: [
      {
        id: "off_01",
        creatorId: "usr_enem_01",
        creatorHandle: "enem_member",
        creatorName: "ENEM Member",
        slug: "saas-landing-mvp",
        title: "High-Converting SaaS Landing Page (Next.js)",
        summary:
          "Production-ready Next.js + Tailwind CSS landing page with responsive layout, SEO, and deployment.",
        scopeChecklist: [
          "Responsive Next.js App Router + Tailwind build",
          "Dark & White theme parity with Core Web Vitals >= 95",
          "Vercel / Cloudflare deployment + source handoff",
        ],
        priceMinor: 120000,
        currency: "USD",
        turnaroundDays: 7,
        revisionLimit: 2,
        feeBearer: "split",
        defaultPowVisibility: "public_full",
        isActive: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 3).toISOString(),
      },
    ],
    contracts: [
      {
        id: "ctr_01",
        contractCode: "ENEM-2026-004192",
        offeringId: "off_01",
        creatorId: "usr_enem_01",
        creatorHandle: "enem_member",
        creatorName: "ENEM Member",
        clientEmail: "founder@acme-studio.io",
        clientCompany: "Acme Studio",
        title: "SaaS Landing Page & Checkout Flow",
        category: "Web Engineering",
        currency: "USD",
        totalAmountMinor: 120000,
        feeBearer: "split",
        powVisibility: "public_full",
        autoReleaseDays: 7,
        checkoutToken: "tok_demo_enem_01",
        milestones: [
          {
            id: "ms_01",
            sequenceNo: 1,
            title: "Milestone 1 — Core Build & Staging Preview",
            amountMinor: 120000,
            platformFeeMinor: 4200,
            currency: "USD",
            status: "funded_held",
            revisionsUsed: 0,
            revisionLimit: 2,
            fundedAt: new Date(Date.now() - 86400 * 1000).toISOString(),
            deliveries: [],
          },
        ],
        createdAt: new Date(Date.now() - 86400 * 1000 * 2).toISOString(),
      },
    ],
    powCards: [],
    retainers: [
      {
        id: "ret_01",
        creatorId: "usr_enem_01",
        creatorHandle: "enem_member",
        clientEmail: "ops@horizon-labs.com",
        title: "Monthly Product Engineering Retainer",
        amountMinor: 240000,
        currency: "USD",
        billingInterval: "monthly",
        cyclesCompleted: 3,
        platformFeeBps: 150,
        status: "active",
        nextBillingAt: new Date(Date.now() + 86400 * 1000 * 18).toISOString(),
        createdAt: new Date(Date.now() - 86400 * 1000 * 60).toISOString(),
      },
    ],
    ledgerTransactions: [
      {
        id: "ltx_seed_01",
        idempotencyKey: "seed_fund_ms_01",
        referenceType: "milestone_fund",
        referenceId: "ms_01",
        description: "Client funded Milestone 1 (ENEM-2026-004192)",
        createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
      },
    ],
    ledgerEntries: [
      {
        id: "len_seed_01",
        transactionId: "ltx_seed_01",
        accountCode: "psp_clearing:USD",
        direction: "debit",
        amountMinor: 120000,
        currency: "USD",
        createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
      },
      {
        id: "len_seed_02",
        transactionId: "ltx_seed_01",
        accountCode: "escrow_held:usr_enem_01:USD",
        direction: "credit",
        amountMinor: 120000,
        currency: "USD",
        createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
      },
    ],
    movieStreams: {},
  };
}

export function readEnemDb(): EnemDatabase {
  const dbPath = getDbPath();
  if (!fs.existsSync(dbPath)) {
    if (globalForEnem.__enemMemoryDb) return globalForEnem.__enemMemoryDb;
    const initial = getDefaultEnemDb();
    globalForEnem.__enemMemoryDb = initial;
    try {
      fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2), "utf-8");
    } catch {
      // Keep in-memory DB if disk is read-only
    }
    return initial;
  }
  try {
    const raw = fs.readFileSync(dbPath, "utf-8");
    const parsed = JSON.parse(raw);
    const defaults = getDefaultEnemDb();
    const normalized: EnemDatabase = {
      ...defaults,
      ...parsed,
      user: { ...defaults.user, ...(parsed.user || {}) },
      accounts: Array.isArray(parsed.accounts)
        ? parsed.accounts
        : defaults.accounts,
      sessions:
        parsed.sessions && typeof parsed.sessions === "object"
          ? parsed.sessions
          : {},
      events: Array.isArray(parsed.events) ? parsed.events : defaults.events,
      projects: Array.isArray(parsed.projects)
        ? parsed.projects.map((p: Record<string, unknown>) => ({
            ...p,
            userId: (p.userId as string) || "usr_enem_01",
            category: p.category || "Movies",
            durationOrSchedule: p.durationOrSchedule || "Scheduled",
          }))
        : defaults.projects,
      chats: Array.isArray(parsed.chats) ? parsed.chats : defaults.chats,
      posts: Array.isArray(parsed.posts) ? parsed.posts : defaults.posts,
      listings: Array.isArray(parsed.listings)
        ? parsed.listings.map((l: Record<string, unknown>) => ({
            ...l,
            tagline: l.tagline || String(l.description || "").slice(0, 60),
            specs: Array.isArray(l.specs) ? l.specs : [],
            featured: Boolean(l.featured),
          }))
        : defaults.listings,
      orders: Array.isArray(parsed.orders) ? parsed.orders : defaults.orders,
      researchNotes: Array.isArray(parsed.researchNotes)
        ? parsed.researchNotes
        : defaults.researchNotes,
      offerings: Array.isArray(parsed.offerings)
        ? parsed.offerings
        : defaults.offerings,
      contracts: Array.isArray(parsed.contracts)
        ? parsed.contracts
        : defaults.contracts,
      powCards: Array.isArray(parsed.powCards)
        ? parsed.powCards
        : defaults.powCards,
      retainers: Array.isArray(parsed.retainers)
        ? parsed.retainers
        : defaults.retainers,
      ledgerTransactions: Array.isArray(parsed.ledgerTransactions)
        ? parsed.ledgerTransactions
        : defaults.ledgerTransactions,
      ledgerEntries: Array.isArray(parsed.ledgerEntries)
        ? parsed.ledgerEntries
        : defaults.ledgerEntries,
      movieStreams:
        parsed.movieStreams && typeof parsed.movieStreams === "object"
          ? parsed.movieStreams
          : {},
    };
    globalForEnem.__enemMemoryDb = normalized;
    return normalized;
  } catch {
    const initial = globalForEnem.__enemMemoryDb || getDefaultEnemDb();
    globalForEnem.__enemMemoryDb = initial;
    return initial;
  }
}

export function writeEnemDb(db: EnemDatabase): EnemDatabase {
  globalForEnem.__enemMemoryDb = db;
  try {
    fs.writeFileSync(getDbPath(), JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Keep in-memory DB if disk write fails
  }
  return db;
}
