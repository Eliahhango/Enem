import { NextRequest, NextResponse } from "next/server";
import { readOnaDb, writeOnaDb } from "@/lib/store";
import { StudioStatus } from "@/lib/types";

export async function GET() {
  const db = readOnaDb();
  return NextResponse.json({
    projects: db.user.signedIn ? db.projects : [],
    signedIn: db.user.signedIn,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = readOnaDb();
  if (!db.user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json({ error: "Project title is required." }, { status: 400 });
  }
  const newProject = {
    id: `proj_${Date.now()}`,
    title: body.title.trim().slice(0, 120),
    description: (body.description || "").trim().slice(0, 3000),
    status: "Planning" as StudioStatus,
    createdAt: new Date().toISOString(),
  };
  db.projects.unshift(newProject);
  writeOnaDb(db);
  return NextResponse.json({ project: newProject, projects: db.projects });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const db = readOnaDb();
  const project = db.projects.find((p) => p.id === body.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  const valid: StudioStatus[] = ["Planning", "In progress", "Review", "Completed"];
  if (valid.includes(body.status)) {
    project.status = body.status;
  }
  writeOnaDb(db);
  return NextResponse.json({ project, projects: db.projects });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const db = readOnaDb();
  db.projects = db.projects.filter((p) => p.id !== id);
  writeOnaDb(db);
  return NextResponse.json({ projects: db.projects });
}
