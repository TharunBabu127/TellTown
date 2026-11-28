import fs from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { resolveSafeUploadPath } from "@/lib/security/upload-validator";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safe = resolveSafeUploadPath(filename);

  if (!safe) {
    return NextResponse.json({ error: "Invalid media filename." }, { status: 400 });
  }

  try {
    const fileBuffer = await fs.readFile(safe.filePath);
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": safe.contentType,
        "Content-Length": String(fileBuffer.byteLength),
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      return NextResponse.json({ error: "Media file not found." }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Unable to read media file." },
      { status: 500 }
    );
  }
}
