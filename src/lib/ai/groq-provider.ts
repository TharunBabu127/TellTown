import { z } from "zod";
import {
  IncidentCategorySchema,
  SeveritySchema,
} from "@/types/incident";
import { TriageEngineInput, TriageEngineResult } from "./types";

const GroqTriageJsonSchema = z.object({
  detectedLanguage: z.string().min(1).max(60),
  category: IncidentCategorySchema,
  severity: SeveritySchema,
  landmarkExtracted: z.string().min(1).max(200),
  detectedCity: z.string().max(80).nullable().optional(),
  transcriptEnglish: z.string().max(2000).nullable().optional(),
  summary: z.string().min(2).max(400),
  safetyAdvice: z.string().min(2).max(500),
  confidence: z.number().min(0).max(1),
  needsClarification: z.boolean().default(false),
  clarificationQuestion: z.string().max(300).nullable().optional(),
});

export function getGroqApiKey(): string | null {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key || key === "your_groq_api_key_here" || key.length < 10) {
    return null;
  }
  return key;
}

export async function transcribeWithGroq(
  audioBuffer: Buffer,
  mimeType: string,
  filename: string
): Promise<{ text: string; lowConfidence: boolean } | null> {
  const apiKey = getGroqApiKey();
  if (!apiKey) return null;

  const form = new FormData();
  const blob = new Blob([new Uint8Array(audioBuffer)], { type: mimeType });
  form.append("file", blob, filename);
  form.append("model", "whisper-large-v3-turbo");
  form.append("response_format", "verbose_json");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const res = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: form,
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as {
      text?: string;
      segments?: Array<{ no_speech_prob?: number }>;
    };
    const text = data.text?.trim() ?? "";
    const avgNoSpeech =
      data.segments && data.segments.length > 0
        ? data.segments.reduce((acc, s) => acc + (s.no_speech_prob ?? 0), 0) /
          data.segments.length
        : 0;

    return {
      text,
      lowConfidence: !text || text.length < 4 || avgNoSpeech > 0.72,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function triageWithGroq(
  input: TriageEngineInput
): Promise<TriageEngineResult | null> {
  const apiKey = getGroqApiKey();
  if (!apiKey) return null;

  const combinedTranscript = input.clarificationAnswer?.trim()
    ? `${input.previousTranscript?.trim() || input.transcript.trim()} — ${input.clarificationAnswer.trim()}`
    : input.transcript.trim();

  if (!combinedTranscript || input.simulateNoise) {
    return null;
  }

  const systemPrompt = `You are TellTown, an Indian multilingual civic safety & municipal triage assistant.
Analyze citizen hazard & essential municipal complaints in English, Tamil, Tanglish, Hindi, Hinglish, Telugu, Marathi, or mixed code-switched speech.
Return ONLY valid JSON matching this schema:
{
  "detectedLanguage": string (e.g. "Tanglish (ta-en)", "Hinglish (hi-en)", "Tamil", "Hindi", "Indian English"),
  "category": "FALLEN_WIRE" | "EXPOSED_CABLE" | "DAMAGED_POLE" | "BROKEN_RAILWAY_TRACK" | "WATER_LEAK" | "WATER_LOGGING" | "SEWAGE_OVERFLOW" | "ROAD_HAZARD" | "STREETLIGHT_OUTAGE" | "GARBAGE_HAZARD" | "OTHER",
  "severity": "CRITICAL" | "HIGH" | "MEDIUM",
  "landmarkExtracted": string (concise landmark; use "Unspecified nearby landmark" if absent),
  "detectedCity": string | null (Indian city/town mentioned or inferred from locality, else null),
  "transcriptEnglish": string | null (If translateToEnglish is true, provide a formal English translation for authorities; if translateToEnglish is false, MUST be null),
  "summary": string (1 crisp sentence for emergency/municipal dispatchers),
  "safetyAdvice": string (immediate actionable safety advice localized to the citizen's language + English clarity),
  "confidence": number (0.0 to 1.0; below 0.60 if audio seems unintelligible/noisy),
  "needsClarification": boolean (true ONLY on first turn if location/landmark is missing OR a damaged pole report lacks sparking status),
  "clarificationQuestion": string | null (1 short question if needsClarification is true, else null)
}`;

  const userPayload = JSON.stringify({
    transcript: combinedTranscript,
    translateToEnglish: input.translateToEnglish,
    isClarificationTurn: Boolean(input.clarificationAnswer?.trim()),
    landmarkHint: input.landmarkHint || null,
    cityHint: input.cityHint || null,
    fallbackCategory: input.fallbackCategory || null,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPayload },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return null;
    }

    const body = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = body.choices?.[0]?.message?.content;
    if (!rawContent) return null;

    const parsedJson: unknown = JSON.parse(rawContent);
    const validated = GroqTriageJsonSchema.safeParse(parsedJson);
    if (!validated.success) return null;

    const data = validated.data;
    const isTooNoisy = data.confidence < 0.6;

    return {
      mode: "live-groq",
      transcriptOriginal: combinedTranscript,
      transcriptEnglish: input.translateToEnglish
        ? (data.transcriptEnglish ?? combinedTranscript)
        : null,
      translatedToEnglish: input.translateToEnglish,
      detectedLanguage: data.detectedLanguage,
      category: input.fallbackCategory ?? data.category,
      severity: data.severity,
      landmarkExtracted:
        data.landmarkExtracted !== "Unspecified nearby landmark"
          ? data.landmarkExtracted
          : input.landmarkHint?.trim() || data.landmarkExtracted,
      detectedCity: data.detectedCity?.trim() || input.cityHint?.trim() || null,
      summary: data.summary,
      safetyAdvice: data.safetyAdvice,
      confidence: data.confidence,
      isTooNoisy,
      needsClarification: isTooNoisy ? false : data.needsClarification,
      clarificationQuestion: isTooNoisy ? null : (data.clarificationQuestion ?? null),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
