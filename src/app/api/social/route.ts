import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeEnemDb } from "@/lib/store";
import { ChatType, SocialPost, SocialPostKind, TelegramChat } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  return NextResponse.json({
    chats: db.chats,
    posts: db.posts,
    signedIn: user.signedIn,
    user,
  });
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { db, user } = await getSessionContext(req);

  if (!user.signedIn) {
    return NextResponse.json(
      { error: "Please sign in from Account before messaging or creating chats." },
      { status: 401 }
    );
  }

  // Create a new Channel, Group, Community, or Direct Chat
  if (body.action === "createChat") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }
    const validTypes: ChatType[] = ["direct", "group", "channel", "community"];
    const type: ChatType = validTypes.includes(body.type as ChatType)
      ? (body.type as ChatType)
      : "group";
    const desc =
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim().slice(0, 300)
        : `${type} workspace`;

    const newChat: TelegramChat = {
      id: `chat_${Date.now()}`,
      name: name.slice(0, 80),
      handle: "@" + name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 18),
      type,
      membersCount: type === "direct" ? 2 : 1,
      description: desc,
      pinnedText: null,
      unread: 0,
      messages: [
        {
          id: `msg_${Date.now()}`,
          sender: user.displayName,
          isMe: true,
          text: `Created ${type}: ${name.slice(0, 80)}`,
          attachment: null,
          reactions: 0,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    db.chats.unshift(newChat);
    writeEnemDb(db);
    return NextResponse.json({ chat: newChat, chats: db.chats });
  }

  // Create a Feed Post or Reel (with optional uploaded media)
  if (body.action === "createPost") {
    const caption = typeof body.caption === "string" ? body.caption.trim() : "";
    const attachment =
      body.attachment && typeof body.attachment === "object"
        ? (body.attachment as SocialPost["attachment"])
        : null;
    if (!caption && !attachment) {
      return NextResponse.json(
        { error: "Post caption or media is required." },
        { status: 400 }
      );
    }
    const kind: SocialPostKind = body.kind === "reel" ? "reel" : "post";
    const post: SocialPost = {
      id: `${kind}_${Date.now()}`,
      author: user.displayName,
      authorHandle: `@${
        user.handle ||
        user.email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase()
      }`,
      kind,
      caption: caption.slice(0, 2000),
      attachment,
      likes: 0,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    db.posts.unshift(post);
    writeEnemDb(db);
    return NextResponse.json({ post, posts: db.posts });
  }

  // Comment on a Feed Post or Reel
  if (body.action === "commentPost") {
    const post = db.posts.find((p) => p.id === body.postId);
    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    const commentText = typeof body.text === "string" ? body.text.trim() : "";
    if (!commentText) {
      return NextResponse.json(
        { error: "Comment text is required." },
        { status: 400 }
      );
    }
    post.comments.push({
      id: `cmt_${Date.now()}`,
      author: user.displayName,
      text: commentText.slice(0, 500),
      createdAt: new Date().toISOString(),
    });
    writeEnemDb(db);
    return NextResponse.json({ post, posts: db.posts });
  }

  // Send a message (with optional media/file attachment)
  const chat = db.chats.find((c) => c.id === body.chatId);
  if (!chat) {
    return NextResponse.json({ error: "Chat not found." }, { status: 404 });
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const attachment =
    body.attachment && typeof body.attachment === "object"
      ? (body.attachment as SocialPost["attachment"])
      : null;
  if (!text && !attachment) {
    return NextResponse.json(
      { error: "Message text or attachment is required." },
      { status: 400 }
    );
  }

  const msg = {
    id: `msg_${Date.now()}`,
    sender: user.displayName,
    isMe: true,
    text: text.slice(0, 4000),
    attachment,
    reactions: 0,
    createdAt: new Date().toISOString(),
  };
  chat.messages.push(msg);
  writeEnemDb(db);
  return NextResponse.json({ chat, chats: db.chats });
}

export async function PATCH(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401 }
    );
  }

  if (body.action === "likePost") {
    const post = db.posts.find((p) => p.id === body.postId);
    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    post.likes += 1;
    writeEnemDb(db);
    return NextResponse.json({ post, posts: db.posts });
  }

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
    chat.pinnedText =
      typeof body.text === "string" && body.text.trim()
        ? body.text.trim().slice(0, 300)
        : null;
  }

  writeEnemDb(db);
  return NextResponse.json({ chat, chats: db.chats });
}
