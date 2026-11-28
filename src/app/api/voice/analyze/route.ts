import { NextRequest, NextResponse } from "next/server";
import { analyzeVoiceReport } from "@/lib/ai/analyze-service";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  MAX_JSON_BYTES,
  UploadValidationError,
  validateAndSaveUpload,
} from "@/lib/security/upload-validator";
import { VoiceAnalyzeInputSchema } from "@/types/incident";

function parseOptionalNumber(val: FormDataEntryValue | null): number | undefined {
  if (typeof val !== "string" || !val.trim()) return undefined;
  const num = Number(val);
  return Number.isFinite(num) ? num : undefined;
}

function parseBoolean(val: FormDataEntryValue | null, defaultValue: boolean): boolean {
  if (typeof val !== "string") return defaultValue;
  if (val === "true") return true;
  if (val === "false") return false;
  return defaultValue;
}

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(request, "voice-analyze", 30);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many analysis requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let rawPayload: Record<string, unknown> = {};
    let savedAudio: { filename: string; mime: string; buffer: Buffer } | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const audioEntry = form.get("audio");

      if (audioEntry instanceof File && audioEntry.size > 0) {
        savedAudio = await validateAndSaveUpload(audioEntry, "audio");
      }

      rawPayload = {
        transcript: typeof form.get("transcript") === "string" ? form.get("transcript") : "",
        clarificationAnswer:
          typeof form.get("clarificationAnswer") === "string"
            ? form.get("clarificationAnswer")
            : "",
        previousTranscript:
          typeof form.get("previousTranscript") === "string"
            ? form.get("previousTranscript")
            : "",
        translateToEnglish: parseBoolean(form.get("translateToEnglish"), true),
        noiseLevelDb: parseOptionalNumber(form.get("noiseLevelDb")),
        simulateNoise: parseBoolean(form.get("simulateNoise"), false),
        fallbackCategory:
          typeof form.get("fallbackCategory") === "string" &&
          form.get("fallbackCategory") !== ""
            ? form.get("fallbackCategory")
            : undefined,
        lat: parseOptionalNumber(form.get("lat")),
        lng: parseOptionalNumber(form.get("lng")),
        landmarkHint:
          typeof form.get("landmarkHint") === "string" ? form.get("landmarkHint") : "",
        cityHint:
          typeof form.get("cityHint") === "string" ? form.get("cityHint") : "",
      };
    } else {
      const rawText = await request.text();
      if (Buffer.byteLength(rawText, "utf8") > MAX_JSON_BYTES) {
        return NextResponse.json(
          { error: "Request JSON payload exceeds 100 KB limit." },
          { status: 413 }
        );
      }
      const parsedJson: unknown = rawText ? JSON.parse(rawText) : {};
      if (!parsedJson || typeof parsedJson !== "object") {
        return NextResponse.json({ error: "Invalid JSON object." }, { status: 400 });
      }
      rawPayload = parsedJson as Record<string, unknown>;
    }

    const validated = VoiceAnalyzeInputSchema.safeParse(rawPayload);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Invalid voice analysis parameters.",
          details: validated.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await analyzeVoiceReport(validated.data, savedAudio);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Malformed JSON request." }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Unable to analyze report right now. Please try again." },
      { status: 500 }
    );
  }
}
