import { NextRequest, NextResponse } from "next/server";
import { MAX_JSON_BYTES } from "@/lib/security/upload-validator";
import { getIncidentById, updateIncident } from "@/lib/storage/incident-repo";
import { UUID_REGEX, UpdateIncidentInputSchema } from "@/types/incident";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid incident ID." }, { status: 400 });
  }

  try {
    const incident = await getIncidentById(id);
    if (!incident) {
      return NextResponse.json({ error: "Incident not found." }, { status: 404 });
    }
    return NextResponse.json({ incident }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch incident." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid incident ID." }, { status: 400 });
  }

  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_JSON_BYTES) {
      return NextResponse.json(
        { error: "Request JSON exceeds 100 KB limit." },
        { status: 413 }
      );
    }

    const body: unknown = rawText ? JSON.parse(rawText) : {};
    const validated = UpdateIncidentInputSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Invalid status update payload.",
          details: validated.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updated = await updateIncident(id, validated.data);
    if (!updated) {
      return NextResponse.json({ error: "Incident not found." }, { status: 404 });
    }

    return NextResponse.json({ incident: updated }, { status: 200 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Malformed JSON body." }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to update incident status." },
      { status: 500 }
    );
  }
}
