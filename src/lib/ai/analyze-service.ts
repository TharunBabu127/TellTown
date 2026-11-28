import {
  VoiceAnalyzeInput,
  VoiceAnalyzeResponse,
  getRoutingForCategory,
} from "@/types/incident";
import {
  getGroqApiKey,
  transcribeWithGroq,
  triageWithGroq,
} from "./groq-provider";
import { runLocalTriage } from "./local-triage";

export async function analyzeVoiceReport(
  input: VoiceAnalyzeInput,
  audio?: { buffer: Buffer; mime: string; filename: string } | null
): Promise<VoiceAnalyzeResponse> {
  let effectiveTranscript = input.transcript;
  let groqNoisySpeech = false;

  if (audio && getGroqApiKey() && !input.simulateNoise) {
    const stt = await transcribeWithGroq(
      audio.buffer,
      audio.mime,
      audio.filename
    );
    if (stt) {
      if (stt.lowConfidence && !effectiveTranscript) {
        groqNoisySpeech = true;
      } else if (stt.text) {
        effectiveTranscript = stt.text;
      }
    }
  }

  let result =
    !groqNoisySpeech && getGroqApiKey() && !input.simulateNoise
      ? await triageWithGroq({
          ...input,
          transcript: effectiveTranscript,
        })
      : null;

  if (!result) {
    result = runLocalTriage({
      ...input,
      transcript: effectiveTranscript,
      simulateNoise: input.simulateNoise || groqNoisySpeech,
    });
  }

  const routing = getRoutingForCategory(
    result.category,
    result.severity,
    result.detectedCity ?? input.cityHint,
    input.lat,
    input.lng
  );

  return {
    mode: result.mode,
    transcriptOriginal: result.transcriptOriginal,
    transcriptEnglish: result.transcriptEnglish,
    translatedToEnglish: result.translatedToEnglish,
    detectedLanguage: result.detectedLanguage,
    category: result.category,
    severity: result.severity,
    department: routing.department,
    departmentLabel: routing.departmentLabel,
    authorityName: routing.authorityName,
    resolvedCity: routing.resolvedCity,
    helpline: routing.helpline,
    emergencyHelpline: routing.emergencyHelpline,
    landmarkExtracted: result.landmarkExtracted,
    summary: result.summary,
    safetyAdvice: result.safetyAdvice,
    confidence: result.confidence,
    isTooNoisy: result.isTooNoisy,
    needsClarification: result.needsClarification,
    clarificationQuestion: result.clarificationQuestion,
    audioFilename: audio?.filename ?? null,
  };
}
