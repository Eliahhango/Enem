import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { readOnaDb, writeOnaDb } from "@/lib/store";
import { ChatType, TelegramChat } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  return NextResponse.json({
    chats: db.chats,
    signedIn: user.signedIn,
    user,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { db, user } = await getSessionContext(req);

  if (!user.signedIn) {
    return NextResponse.json(
      { error: "Please sign in from Account before messaging or creating chats." },
      { status: 401 }
    );
  }

  // Create a new Channel, Group, Community, or Direct Chat
  if (body.action === "createChat") {
    const name = (body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }
    const validTypes: ChatType[] = ["direct", "group", "channel", "community"];
    const type: ChatType = validTypes.includes(body.type) ? body.type : "group";

    const newChat: TelegramChat = {
      id: `chat_${Date.now()}`,
      name,
      handle: "@" + name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 18),
      type,
      membersCount: type === "direct" ? 2 : 1,
      description: (body.description || "").trim() || `${type} workspace`,
      pinnedText: null,
      unread: 0,
      messages: [
        {
          id: `msg_${Date.now()}`,
          sender: user.displayName,
          isMe: true,
          text: `Created ${type}: ${name}`,
          attachment: null,
          reactions: 0,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    db.chats.unshift(newChat);
    writeOnaDb(db);
    return NextResponse.json({ chat: newChat, chats: db.chats });
  }

  // Send a message (with optional media/file attachment)
  const chat = db.chats.find((c) => c.id === body.chatId);
  if (!chat) {
    return NextResponse.json({ error: "Chat not found." }, { status: 404 });
  }
  const text = (body.text || "").trim();
  if (!text && !body.attachment) {
    return NextResponse.json(
      { error: "Message text or attachment is required." },
      { status: 400 }
    );
  }

  const msg = {
    id: `msg_${Date.now()}`,
    sender: user.displayName,
    isMe: true,
    text,
    attachment: body.attachment || null,
    reactions: 0,
    createdAt: new Date().toISOString(),
  };
  chat.messages.push(msg);
  writeOnaDb(db);
  return NextResponse.json({ chat, chats: db.chats });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const db = readOnaDb();
  const chat = db.chats.find((c) => c.id === body.chatId);
  if (!chat) {
    return NextResponse.json({ error: "Chat not found." }, { status: 404 });
  }

  if (body.action === "markRead") {
    chat.unread = 0;
  } else if (body.action === "react") {
    const msg = chat.messages.find((m) => m.id === body.messageId);
    if (msg) msg.reactions += 1;
  } else if (body.action === "pin") {
    chat.pinnedText = body.text || null;
  }

  writeOnaDb(db);
  return NextResponse.json({ chat, chats: db.chats });
}
