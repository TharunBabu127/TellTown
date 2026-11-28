import { AnalysisMode, IncidentCategory, Severity } from "@/types/incident";

export interface TriageEngineInput {
  transcript: string;
  clarificationAnswer?: string;
  previousTranscript?: string;
  translateToEnglish: boolean;
  noiseLevelDb?: number;
  simulateNoise?: boolean;
  fallbackCategory?: IncidentCategory;
  landmarkHint?: string;
  cityHint?: string;
}

export interface TriageEngineResult {
  mode: AnalysisMode;
  transcriptOriginal: string;
  transcriptEnglish: string | null;
  translatedToEnglish: boolean;
  detectedLanguage: string;
  category: IncidentCategory;
  severity: Severity;
  landmarkExtracted: string;
  detectedCity: string | null;
  summary: string;
  safetyAdvice: string;
  confidence: number;
  isTooNoisy: boolean;
  needsClarification: boolean;
  clarificationQuestion: string | null;
}
