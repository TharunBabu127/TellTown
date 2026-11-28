import { z } from "zod";

export const IncidentCategorySchema = z.enum([
  "FALLEN_WIRE",
  "EXPOSED_CABLE",
  "DAMAGED_POLE",
  "BROKEN_RAILWAY_TRACK",
  "ROAD_HAZARD",
  "WATER_LEAK",
  "OTHER",
]);
export type IncidentCategory = z.infer<typeof IncidentCategorySchema>;

export const SeveritySchema = z.enum(["CRITICAL", "HIGH", "MEDIUM"]);
export type Severity = z.infer<typeof SeveritySchema>;

export const IncidentStatusSchema = z.enum([
  "REPORTED",
  "VERIFIED",
  "DISPATCHED",
  "RESOLVED",
]);
export type IncidentStatus = z.infer<typeof IncidentStatusSchema>;

export const DepartmentSchema = z.enum([
  "ELECTRICITY_BOARD",
  "INDIAN_RAILWAYS",
  "MUNICIPAL_CORP",
]);
export type Department = z.infer<typeof DepartmentSchema>;

export const AnalysisModeSchema = z.enum(["live-groq", "local-demo"]);
export type AnalysisMode = z.infer<typeof AnalysisModeSchema>;

export const TRACKING_CODE_REGEX = /^TT-\d{4,6}$/;
export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const SAFE_UPLOAD_FILENAME_REGEX =
  /^[a-f0-9-]{36}\.(webm|ogg|mp4|wav|jpg|jpeg|png|webp)$/;

export const CATEGORY_LABELS: Record<IncidentCategory, string> = {
  FALLEN_WIRE: "Fallen Live Wire",
  EXPOSED_CABLE: "Exposed Cable",
  DAMAGED_POLE: "Damaged Utility Pole",
  BROKEN_RAILWAY_TRACK: "Broken Railway Track",
  ROAD_HAZARD: "Road Hazard / Sinkhole",
  WATER_LEAK: "Burst Water Main",
  OTHER: "Other Public Hazard",
};

export const DEPARTMENT_LABELS: Record<Department, string> = {
  ELECTRICITY_BOARD: "Electricity Board (DISCOM)",
  INDIAN_RAILWAYS: "Indian Railways",
  MUNICIPAL_CORP: "Municipal Corporation",
};

export interface DepartmentRouting {
  department: Department;
  departmentLabel: string;
  helpline: string;
  emergencyHelpline: string | null;
}

export function getRoutingForCategory(
  category: IncidentCategory,
  severity: Severity
): DepartmentRouting {
  const emergencyHelpline = severity === "CRITICAL" ? "112" : null;

  switch (category) {
    case "FALLEN_WIRE":
    case "EXPOSED_CABLE":
    case "DAMAGED_POLE":
      return {
        department: "ELECTRICITY_BOARD",
        departmentLabel: DEPARTMENT_LABELS.ELECTRICITY_BOARD,
        helpline: "1912",
        emergencyHelpline,
      };
    case "BROKEN_RAILWAY_TRACK":
      return {
        department: "INDIAN_RAILWAYS",
        departmentLabel: DEPARTMENT_LABELS.INDIAN_RAILWAYS,
        helpline: "139",
        emergencyHelpline,
      };
    case "ROAD_HAZARD":
    case "WATER_LEAK":
    case "OTHER":
      return {
        department: "MUNICIPAL_CORP",
        departmentLabel: DEPARTMENT_LABELS.MUNICIPAL_CORP,
        helpline: "155304",
        emergencyHelpline,
      };
  }
}

export const LocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  landmark: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(80).default("Coimbatore"),
  gpsCaptured: z.boolean().default(false),
});
export type IncidentLocation = z.infer<typeof LocationSchema>;

export const AuditEntrySchema = z.object({
  status: IncidentStatusSchema,
  note: z.string().trim().min(1).max(400),
  actor: z.string().trim().min(1).max(80),
  timestamp: z.string().datetime(),
});
export type AuditEntry = z.infer<typeof AuditEntrySchema>;

export const IncidentSchema = z.object({
  id: z.string().regex(UUID_REGEX),
  trackingCode: z.string().regex(TRACKING_CODE_REGEX),
  category: IncidentCategorySchema,
  severity: SeveritySchema,
  department: DepartmentSchema,
  helpline: z.string().min(2).max(12),
  emergencyHelpline: z.string().min(2).max(12).nullable(),
  status: IncidentStatusSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  location: LocationSchema,
  transcriptOriginal: z.string().trim().min(1).max(2000),
  transcriptEnglish: z.string().trim().max(2000).nullable(),
  translatedToEnglish: z.boolean(),
  detectedLanguage: z.string().trim().min(1).max(60),
  summary: z.string().trim().min(1).max(400),
  safetyAdvice: z.string().trim().min(1).max(500),
  confidence: z.number().min(0).max(1),
  analysisMode: AnalysisModeSchema,
  audioFilename: z.string().regex(SAFE_UPLOAD_FILENAME_REGEX).nullable(),
  photoFilename: z.string().regex(SAFE_UPLOAD_FILENAME_REGEX).nullable(),
  auditLog: z.array(AuditEntrySchema).min(1),
});
export type Incident = z.infer<typeof IncidentSchema>;

export const CreateIncidentInputSchema = z.object({
  category: IncidentCategorySchema,
  severity: SeveritySchema,
  location: LocationSchema,
  transcriptOriginal: z.string().trim().min(2).max(2000),
  transcriptEnglish: z.string().trim().max(2000).nullable().optional(),
  translatedToEnglish: z.boolean().default(true),
  detectedLanguage: z.string().trim().min(1).max(60).default("Indian English"),
  summary: z.string().trim().min(2).max(400),
  safetyAdvice: z.string().trim().min(2).max(500),
  confidence: z.number().min(0).max(1).default(0.9),
  analysisMode: AnalysisModeSchema.default("local-demo"),
  audioFilename: z
    .string()
    .regex(SAFE_UPLOAD_FILENAME_REGEX)
    .nullable()
    .optional(),
  photoFilename: z
    .string()
    .regex(SAFE_UPLOAD_FILENAME_REGEX)
    .nullable()
    .optional(),
});
export type CreateIncidentInput = z.infer<typeof CreateIncidentInputSchema>;

export const UpdateIncidentInputSchema = z.object({
  status: IncidentStatusSchema,
  note: z.string().trim().min(1).max(400).optional(),
  actor: z.string().trim().min(1).max(80).default("Control Room Dispatcher"),
});
export type UpdateIncidentInput = z.infer<typeof UpdateIncidentInputSchema>;

export const IncidentQuerySchema = z.object({
  department: DepartmentSchema.optional(),
  severity: SeveritySchema.optional(),
  status: IncidentStatusSchema.optional(),
  q: z.string().trim().max(120).optional(),
});

export const VoiceAnalyzeInputSchema = z.object({
  transcript: z.string().trim().max(2000).optional().default(""),
  clarificationAnswer: z.string().trim().max(1000).optional().default(""),
  previousTranscript: z.string().trim().max(2000).optional().default(""),
  translateToEnglish: z.boolean().default(true),
  noiseLevelDb: z.number().min(-100).max(120).optional(),
  simulateNoise: z.boolean().optional().default(false),
  fallbackCategory: IncidentCategorySchema.optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  landmarkHint: z.string().trim().max(200).optional().default(""),
  cityHint: z.string().trim().max(80).optional().default(""),
});
export type VoiceAnalyzeInput = z.infer<typeof VoiceAnalyzeInputSchema>;

export interface VoiceAnalyzeResponse {
  mode: AnalysisMode;
  transcriptOriginal: string;
  transcriptEnglish: string | null;
  translatedToEnglish: boolean;
  detectedLanguage: string;
  category: IncidentCategory;
  severity: Severity;
  department: Department;
  departmentLabel: string;
  helpline: string;
  emergencyHelpline: string | null;
  landmarkExtracted: string;
  summary: string;
  safetyAdvice: string;
  confidence: number;
  isTooNoisy: boolean;
  needsClarification: boolean;
  clarificationQuestion: string | null;
  audioFilename: string | null;
}

export const CITY_PRESETS: Array<{
  name: string;
  lat: number;
  lng: number;
  defaultLandmark: string;
}> = [
  {
    name: "Coimbatore",
    lat: 11.0168,
    lng: 76.9558,
    defaultLandmark: "Gandhipuram Cross Cut Road",
  },
  {
    name: "Chennai",
    lat: 13.0827,
    lng: 80.2707,
    defaultLandmark: "Anna Salai Near LIC Signal",
  },
  {
    name: "Bengaluru",
    lat: 12.9716,
    lng: 77.5946,
    defaultLandmark: "MG Road Metro Junction",
  },
  {
    name: "New Delhi",
    lat: 28.6139,
    lng: 77.209,
    defaultLandmark: "Connaught Place Outer Circle",
  },
];
