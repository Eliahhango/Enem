import fs from "fs";
import { NextRequest, NextResponse } from "next/server";
import { getUploadFilePath } from "@/lib/store";

const SAFE_FILE_ID_RE = /^[a-zA-Z0-9_-]{6,80}$/;

const SAFE_INLINE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "audio/ogg",
  "application/pdf",
]);

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;
  if (!SAFE_FILE_ID_RE.test(fileId)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  const rawName = req.nextUrl.searchParams.get("name") || fileId;
  const safeName = rawName.replace(/["\r\n\\/]/g, "_").slice(0, 140) || fileId;
  const requestedMime = (req.nextUrl.searchParams.get("mime") || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  const wantsInline = req.nextUrl.searchParams.get("inline") === "1";

  const isSafeInline = wantsInline && SAFE_INLINE_MIMES.has(requestedMime);
  const contentType = isSafeInline ? requestedMime : "application/octet-stream";
  const disposition = isSafeInline ? "inline" : "attachment";

  const filePath = getUploadFilePath(fileId);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `${disposition}; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
