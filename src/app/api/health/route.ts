import { NextResponse } from "next/server";
import { getGroqApiKey } from "@/lib/ai/groq-provider";

export async function GET() {
  const mode = getGroqApiKey() ? "live-groq" : "local-demo";
  return NextResponse.json(
    {
      status: "ok",
      mode,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
