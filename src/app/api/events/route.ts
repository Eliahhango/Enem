import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeOnaDb } from "@/lib/store";
import { EventCategory, EventStatus, OnaEvent } from "@/lib/types";

const VALID_CATEGORIES: EventCategory[] = [
  "Broadcast",
  "Community",
  "Launch",
  "Workshop",
  "Live",
];

const VALID_STATUSES: EventStatus[] = [
  "Scheduled",
  "Live",
  "Completed",
  "Paused",
];

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ events: [], signedIn: false });
  }
  const userEvents = db.events.filter((e) => e.userId === user.id);
  return NextResponse.json({ events: userEvents, signedIn: true });
}

export async function POST(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const body = await req.json();
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) {
    return NextResponse.json(
      { error: "Event title is required." },
      { status: 400 }
    );
  }

  const category: EventCategory = VALID_CATEGORIES.includes(body.category)
    ? body.category
    : "Live";
  const status: EventStatus = VALID_STATUSES.includes(body.status)
    ? body.status
    : "Scheduled";

  const newEvent: OnaEvent = {
    id: `evt_${Date.now()}`,
    userId: user.id,
    title: title.slice(0, 120),
    description:
      typeof body.description === "string"
        ? body.description.trim().slice(0, 1000)
        : "",
    category,
    status,
    scheduledFor:
      (typeof body.scheduledFor === "string" && body.scheduledFor.trim()) ||
      "Upcoming",
    locationOrStream:
      (typeof body.locationOrStream === "string" &&
        body.locationOrStream.trim()) ||
      "ENEM Workspace",
    attendeesCount: Number(body.attendeesCount) > 0 ? Number(body.attendeesCount) : 0,
    createdAt: new Date().toISOString(),
  };

  db.events.unshift(newEvent);
  writeOnaDb(db);
  return NextResponse.json({
    event: newEvent,
    events: db.events.filter((e) => e.userId === user.id),
  });
}

export async function PATCH(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const body = await req.json();
  const event = db.events.find(
    (e) => e.id === body.id && e.userId === user.id
  );
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (VALID_STATUSES.includes(body.status)) {
    event.status = body.status;
  }
  if (typeof body.attendeesCount === "number" && body.attendeesCount >= 0) {
    event.attendeesCount = body.attendeesCount;
  }

  writeOnaDb(db);
  return NextResponse.json({
    event,
    events: db.events.filter((e) => e.userId === user.id),
  });
}

export async function DELETE(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  const target = db.events.find((e) => e.id === id && e.userId === user.id);
  if (!target) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  db.events = db.events.filter((e) => !(e.id === id && e.userId === user.id));
  writeOnaDb(db);
  return NextResponse.json({
    events: db.events.filter((e) => e.userId === user.id),
  });
}
