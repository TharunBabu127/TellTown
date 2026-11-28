import { NextRequest, NextResponse } from "next/server";
import { getGroqApiKey } from "@/lib/ai/groq-provider";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  MAX_JSON_BYTES,
  UploadValidationError,
  validateAndSaveUpload,
} from "@/lib/security/upload-validator";
import {
  createIncident,
  getIncidentStats,
  listIncidents,
} from "@/lib/storage/incident-repo";
import {
  CreateIncidentInputSchema,
  IncidentQuerySchema,
} from "@/types/incident";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const rawQuery = {
      department: sp.get("department") || undefined,
      severity: sp.get("severity") || undefined,
      status: sp.get("status") || undefined,
      q: sp.get("q") || undefined,
    };

    const validated = IncidentQuerySchema.safeParse(rawQuery);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid filter query parameters." },
        { status: 400 }
      );
    }

    const [incidents, stats] = await Promise.all([
      listIncidents(validated.data),
      getIncidentStats(),
    ]);

    return NextResponse.json(
      {
        incidents,
        stats,
        mode: getGroqApiKey() ? "live-groq" : "local-demo",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load incidents." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(request, "create-incident", 30);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many report submissions. Please wait before submitting again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let payload: unknown;
    let photoFilename: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const rawJsonField = form.get("payload");
      if (typeof rawJsonField !== "string") {
        return NextResponse.json(
          { error: "Missing incident payload field." },
          { status: 400 }
        );
      }
      if (Buffer.byteLength(rawJsonField, "utf8") > MAX_JSON_BYTES) {
        return NextResponse.json(
          { error: "Incident metadata exceeds 100 KB limit." },
          { status: 413 }
        );
      }
      payload = JSON.parse(rawJsonField);

      const photoEntry = form.get("photo");
      if (photoEntry instanceof File && photoEntry.size > 0) {
        const saved = await validateAndSaveUpload(photoEntry, "photo");
        photoFilename = saved.filename;
      }
    } else {
      const rawText = await request.text();
      if (Buffer.byteLength(rawText, "utf8") > MAX_JSON_BYTES) {
        return NextResponse.json(
          { error: "Request JSON exceeds 100 KB limit." },
          { status: 413 }
        );
      }
      payload = JSON.parse(rawText);
    }

    const validated = CreateIncidentInputSchema.safeParse(payload);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Invalid incident submission.",
          details: validated.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const created = await createIncident({
      ...validated.data,
      photoFilename: photoFilename ?? validated.data.photoFilename ?? null,
    });

    return NextResponse.json({ incident: created }, { status: 201 });
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Malformed JSON body." }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Unable to save incident report." },
      { status: 500 }
    );
  }
}
