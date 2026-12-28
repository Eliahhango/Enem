import fs from "fs";
import { NextRequest, NextResponse } from "next/server";
import { getUploadFilePath } from "@/lib/store";

function formatBytes(bytes: number): string {
  if (!bytes) return "1 KB";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  const id = `ona_media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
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
