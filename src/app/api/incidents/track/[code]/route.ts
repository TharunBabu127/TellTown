import { NextRequest, NextResponse } from "next/server";
import { getIncidentByTrackingCode } from "@/lib/storage/incident-repo";
import { TRACKING_CODE_REGEX } from "@/types/incident";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const normalized = code.trim().toUpperCase();

  if (!TRACKING_CODE_REGEX.test(normalized)) {
    return NextResponse.json(
      { error: "Invalid tracking code format. Expected format: TT-4821." },
      { status: 400 }
    );
  }

  try {
    const incident = await getIncidentByTrackingCode(normalized);
    if (!incident) {
      return NextResponse.json(
        { error: `No incident found for tracking ID ${normalized}.` },
        { status: 404 }
      );
    }
    return NextResponse.json({ incident }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to retrieve incident status." },
      { status: 500 }
    );
  }
}
