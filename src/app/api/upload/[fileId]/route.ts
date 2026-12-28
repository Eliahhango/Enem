import fs from "fs";
import { NextRequest, NextResponse } from "next/server";
import { getUploadFilePath } from "@/lib/store";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;
  const fileName = req.nextUrl.searchParams.get("name") || fileId;
  const mime = req.nextUrl.searchParams.get("mime") || "application/octet-stream";
  const inline = req.nextUrl.searchParams.get("inline") === "1";
  const filePath = getUploadFilePath(fileId);

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `${
        inline ? "inline" : "attachment"
      }; filename="${fileName.replace(/"/g, "")}"`,
    },
  });
}

