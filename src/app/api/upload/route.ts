import fs from "fs";
import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { getUploadFilePath } from "@/lib/store";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (!bytes) return "1 KB";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export async function POST(req: NextRequest) {
  const { user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "File exceeds the 10 MB upload limit." },
      { status: 413 }
    );
  }

  const id = `enem_media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(getUploadFilePath(id), buffer);

  const mimeType = file.type || "application/octet-stream";
  const url = `/api/upload/${encodeURIComponent(id)}?name=${encodeURIComponent(
    file.name
  )}&mime=${encodeURIComponent(mimeType)}`;

  return NextResponse.json({
    id,
    name: file.name,
    size: formatBytes(file.size),
    mimeType,
    url,
  });
}
