import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeOnaDb } from "@/lib/store";
import { StudioCategory, StudioStatus } from "@/lib/types";

const VALID_CATEGORIES: StudioCategory[] = [
  "Live Streaming",
  "Movies",
  "Sports",
  "Kids",
];

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ projects: [], signedIn: false });
  }
  return NextResponse.json({
    projects: db.projects.filter((p) => p.userId === user.id),
    signedIn: true,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json(
      { error: "Project title is required." },
      { status: 400 }
    );
  }
  const category: StudioCategory = VALID_CATEGORIES.includes(body.category)
    ? body.category
    : "Movies";

  const newProject = {
    id: `proj_${Date.now()}`,
    userId: user.id,
    title: body.title.trim().slice(0, 120),
    description: (body.description || "").trim().slice(0, 3000),
    category,
    status: "Planning" as StudioStatus,
    durationOrSchedule:
      (body.durationOrSchedule || "").trim().slice(0, 60) || "Scheduled",
    createdAt: new Date().toISOString(),
  };
  db.projects.unshift(newProject);
  writeOnaDb(db);
  return NextResponse.json({
    project: newProject,
    projects: db.projects.filter((p) => p.userId === user.id),
  });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  const project = db.projects.find(
    (p) => p.id === body.id && p.userId === user.id
  );
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  const valid: StudioStatus[] = ["Planning", "In progress", "Review", "Completed"];
  if (valid.includes(body.status)) {
    project.status = body.status;
  }
  writeOnaDb(db);
  return NextResponse.json({
    project,
    projects: db.projects.filter((p) => p.userId === user.id),
  });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  db.projects = db.projects.filter(
    (p) => !(p.id === id && p.userId === user.id)
  );
  writeOnaDb(db);
  return NextResponse.json({
    projects: db.projects.filter((p) => p.userId === user.id),
  });
}
