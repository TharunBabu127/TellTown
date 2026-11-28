import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { ensureStorageDirs, getUploadsDir } from "@/lib/storage/paths";
import { SAFE_UPLOAD_FILENAME_REGEX } from "@/types/incident";

export const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_JSON_BYTES = 100 * 1024; // 100 KB

type MediaKind = "audio" | "photo";

interface SignatureMatch {
  ext: string;
  mime: string;
}

const AUDIO_MIMES = new Set([
  "audio/webm",
  "video/webm",
  "audio/ogg",
  "application/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
]);

const PHOTO_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function normalizeMime(rawMime: string): string {
  return rawMime.split(";")[0]?.trim().toLowerCase() ?? "";
}

function matchMagicBytes(buf: Buffer, kind: MediaKind): SignatureMatch | null {
  if (buf.length < 12) {
    return null;
  }

  if (kind === "audio") {
    // WebM / Matroska EBML header: 1A 45 DF A3
    if (
      buf[0] === 0x1a &&
      buf[1] === 0x45 &&
      buf[2] === 0xdf &&
      buf[3] === 0xa3
    ) {
      return { ext: "webm", mime: "audio/webm" };
    }
    // Ogg header: "OggS"
    if (buf.subarray(0, 4).toString("ascii") === "OggS") {
      return { ext: "ogg", mime: "audio/ogg" };
    }
    // MP4 / M4A container: "ftyp" at offset 4
    if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
      return { ext: "mp4", mime: "audio/mp4" };
    }
    // WAV RIFF....WAVE
    if (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WAVE"
    ) {
      return { ext: "wav", mime: "audio/wav" };
    }
    return null;
  }

  // Photo magic bytes
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export class UploadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadValidationError";
  }
}

export async function validateAndSaveUpload(
  file: File,
  kind: MediaKind
): Promise<{ filename: string; mime: string; buffer: Buffer }> {
  const maxSize = kind === "audio" ? MAX_AUDIO_BYTES : MAX_PHOTO_BYTES;
  if (file.size <= 0) {
    throw new UploadValidationError(`Uploaded ${kind} file is empty.`);
  }
  if (file.size > maxSize) {
    const limitMb = Math.round(maxSize / (1024 * 1024));
    throw new UploadValidationError(
      `Uploaded ${kind} exceeds the ${limitMb} MB size limit.`
    );
  }

  const normalizedMime = normalizeMime(file.type);
  const allowedMimes = kind === "audio" ? AUDIO_MIMES : PHOTO_MIMES;
  if (normalizedMime && !allowedMimes.has(normalizedMime)) {
    throw new UploadValidationError(
      `Unsupported ${kind} MIME type: ${normalizedMime}.`
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.length > maxSize) {
    throw new UploadValidationError(`Uploaded ${kind} exceeds max byte limit.`);
  }

  const detected = matchMagicBytes(buffer, kind);
  if (!detected) {
    throw new UploadValidationError(
      `Invalid ${kind} file signature. Please upload a valid ${
        kind === "audio" ? "WebM, Ogg, MP4, or WAV" : "JPEG, PNG, or WebP"
      } file.`
    );
  }

  await ensureStorageDirs();
  const uploadsRoot = path.resolve(getUploadsDir());
  const safeFilename = `${crypto.randomUUID()}.${detected.ext}`;
  const targetPath = path.resolve(uploadsRoot, safeFilename);

  if (!targetPath.startsWith(uploadsRoot + path.sep)) {
    throw new UploadValidationError("Unsafe destination path rejected.");
  }

  await fs.writeFile(targetPath, buffer, { mode: 0o640 });

  return {
    filename: safeFilename,
    mime: detected.mime,
    buffer,
  };
}

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  webm: "audio/webm",
  ogg: "audio/ogg",
  mp4: "audio/mp4",
  wav: "audio/wav",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export function resolveSafeUploadPath(
  filename: string
): { filePath: string; contentType: string } | null {
  if (!SAFE_UPLOAD_FILENAME_REGEX.test(filename)) {
    return null;
  }

  const uploadsRoot = path.resolve(getUploadsDir());
  const resolved = path.resolve(uploadsRoot, filename);
  if (!resolved.startsWith(uploadsRoot + path.sep)) {
    return null;
  }

  const ext = path.extname(filename).slice(1).toLowerCase();
  const contentType = EXT_TO_CONTENT_TYPE[ext];
  if (!contentType) {
    return null;
  }

  return { filePath: resolved, contentType };
}
