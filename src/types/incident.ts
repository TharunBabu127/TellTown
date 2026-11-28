import { z } from "zod";

export const IncidentCategorySchema = z.enum([
  "FALLEN_WIRE",
  "EXPOSED_CABLE",
  "DAMAGED_POLE",
  "BROKEN_RAILWAY_TRACK",
  "WATER_LEAK",
  "WATER_LOGGING",
  "SEWAGE_OVERFLOW",
  "ROAD_HAZARD",
  "STREETLIGHT_OUTAGE",
  "GARBAGE_HAZARD",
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
  WATER_LEAK: "Broken Pipe / Water Leak",
  WATER_LOGGING: "Water Stacking / Waterlogging",
  SEWAGE_OVERFLOW: "Drainage / Sewage Overflow",
  ROAD_HAZARD: "Road Hazard / Sinkhole",
  STREETLIGHT_OUTAGE: "Streetlight Outage",
  GARBAGE_HAZARD: "Waste / Sanitation Hazard",
  OTHER: "Other Municipal Hazard",
};

export const DEPARTMENT_LABELS: Record<Department, string> = {
  ELECTRICITY_BOARD: "Electricity Board (DISCOM)",
  INDIAN_RAILWAYS: "Indian Railways",
  MUNICIPAL_CORP: "Municipal Corporation",
};

export interface CityPreset {
  name: string;
  aliases: string[];
  lat: number;
  lng: number;
  defaultLandmark: string;
  municipalCorp: string;
  municipalHelpline: string;
  electricityBoard: string;
  railwayZone: string;
}

export const CITY_PRESETS: CityPreset[] = [
  {
    name: "Coimbatore",
    aliases: ["coimbatore", "kovai", "gandhipuram", "rs puram", "peelamedu", "ukkadam"],
    lat: 11.0168,
    lng: 76.9558,
    defaultLandmark: "Gandhipuram Cross Cut Road",
    municipalCorp: "Coimbatore City Municipal Corporation (CCMC)",
    municipalHelpline: "1800-425-7777",
    electricityBoard: "TANGEDCO — Coimbatore Circle",
    railwayZone: "Southern Railway — Salem Division",
  },
  {
    name: "Chennai",
    aliases: [
      "chennai",
      "madras",
      "velachery",
      "t nagar",
      "adyar",
      "anna nagar",
      "perambur",
      "tambaram",
      "koyambedu",
    ],
    lat: 13.0827,
    lng: 80.2707,
    defaultLandmark: "Anna Salai Near LIC Signal",
    municipalCorp: "Greater Chennai Corporation (GCC)",
    municipalHelpline: "1913",
    electricityBoard: "TANGEDCO — Chennai Metro",
    railwayZone: "Southern Railway — Chennai Division",
  },
  {
    name: "Bengaluru",
    aliases: [
      "bengaluru",
      "bangalore",
      "koramangala",
      "indiranagar",
      "whitefield",
      "jayanagar",
      "mg road",
    ],
    lat: 12.9716,
    lng: 77.5946,
    defaultLandmark: "MG Road Metro Junction",
    municipalCorp: "Bruhat Bengaluru Mahanagara Palike (BBMP)",
    municipalHelpline: "1533",
    electricityBoard: "BESCOM — Bengaluru",
    railwayZone: "South Western Railway — Bengaluru",
  },
  {
    name: "New Delhi",
    aliases: ["new delhi", "delhi", "connaught place", "karol bagh", "rohini", "dwarka"],
    lat: 28.6139,
    lng: 77.209,
    defaultLandmark: "Connaught Place Outer Circle",
    municipalCorp: "Municipal Corporation of Delhi (MCD / NDMC)",
    municipalHelpline: "155305",
    electricityBoard: "BSES / Tata Power Delhi (DISCOM)",
    railwayZone: "Northern Railway — Delhi Division",
  },
  {
    name: "Mumbai",
    aliases: ["mumbai", "bombay", "bandra", "andheri", "dadar", "colaba", "borivali"],
    lat: 19.076,
    lng: 72.8777,
    defaultLandmark: "Dadar TT Circle",
    municipalCorp: "Brihanmumbai Municipal Corporation (BMC)",
    municipalHelpline: "1916",
    electricityBoard: "BEST / Adani Electricity Mumbai",
    railwayZone: "Central / Western Railway — Mumbai",
  },
  {
    name: "Hyderabad",
    aliases: ["hyderabad", "secunderabad", "banjara hills", "madhapur", "kukatpally"],
    lat: 17.385,
    lng: 78.4867,
    defaultLandmark: "Tank Bund Road Junction",
    municipalCorp: "Greater Hyderabad Municipal Corp (GHMC)",
    municipalHelpline: "040-21111111",
    electricityBoard: "TGSPDCL — Hyderabad",
    railwayZone: "South Central Railway — Secunderabad",
  },
  {
    name: "Madurai",
    aliases: ["madurai", "mattuthavani", "anna nagar madurai", "simmakkal"],
    lat: 9.9252,
    lng: 78.1198,
    defaultLandmark: "Periyar Bus Stand Junction",
    municipalCorp: "Madurai City Municipal Corporation",
    municipalHelpline: "1800-425-7700",
    electricityBoard: "TANGEDCO — Madurai Region",
    railwayZone: "Southern Railway — Madurai Division",
  },
  {
    name: "Pune",
    aliases: ["pune", "shivajinagar", "kothrud", "hinjewadi", "hadapsar"],
    lat: 18.5204,
    lng: 73.8567,
    defaultLandmark: "Shivajinagar Bus Depot",
    municipalCorp: "Pune Municipal Corporation (PMC)",
    municipalHelpline: "1800-103-0222",
    electricityBoard: "MSEDCL — Pune Zone",
    railwayZone: "Central Railway — Pune Division",
  },
];

export function resolveCityPreset(
  cityHint?: string,
  lat?: number,
  lng?: number
): { preset: CityPreset | null; resolvedCity: string } {
  const cleanHint = cityHint?.trim() ?? "";
  if (cleanHint) {
    const lower = cleanHint.toLowerCase();
    for (const preset of CITY_PRESETS) {
      if (
        preset.name.toLowerCase() === lower ||
        preset.aliases.some((alias) => lower.includes(alias))
      ) {
        return { preset, resolvedCity: preset.name };
      }
    }
    return { preset: null, resolvedCity: cleanHint };
  }

  if (lat !== undefined && lng !== undefined) {
    let best: CityPreset | null = null;
    let bestDistSq = Infinity;
    for (const preset of CITY_PRESETS) {
      const dLat = preset.lat - lat;
      const dLng = preset.lng - lng;
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        best = preset;
      }
    }
    // ~0.45 deg radius (~50 km)
    if (best && bestDistSq <= 0.25) {
      return { preset: best, resolvedCity: best.name };
    }
  }

  return { preset: CITY_PRESETS[0], resolvedCity: CITY_PRESETS[0].name };
}

export interface DepartmentRouting {
  department: Department;
  departmentLabel: string;
  authorityName: string;
  helpline: string;
  emergencyHelpline: string | null;
  resolvedCity: string;
}

export function getRoutingForCategory(
  category: IncidentCategory,
  severity: Severity,
  city?: string,
  lat?: number,
  lng?: number
): DepartmentRouting {
  const emergencyHelpline = severity === "CRITICAL" ? "112" : null;
  const { preset, resolvedCity } = resolveCityPreset(city, lat, lng);

  switch (category) {
    case "FALLEN_WIRE":
    case "EXPOSED_CABLE":
    case "DAMAGED_POLE":
      return {
        department: "ELECTRICITY_BOARD",
        departmentLabel: DEPARTMENT_LABELS.ELECTRICITY_BOARD,
        authorityName:
          preset?.electricityBoard ?? `${resolvedCity} Electricity Board (DISCOM)`,
        helpline: "1912",
        emergencyHelpline,
        resolvedCity,
      };
    case "BROKEN_RAILWAY_TRACK":
      return {
        department: "INDIAN_RAILWAYS",
        departmentLabel: DEPARTMENT_LABELS.INDIAN_RAILWAYS,
        authorityName: preset?.railwayZone ?? "Indian Railways Emergency Control",
        helpline: "139",
        emergencyHelpline,
        resolvedCity,
      };
    case "WATER_LEAK":
    case "WATER_LOGGING":
    case "SEWAGE_OVERFLOW":
    case "ROAD_HAZARD":
    case "STREETLIGHT_OUTAGE":
    case "GARBAGE_HAZARD":
    case "OTHER":
      return {
        department: "MUNICIPAL_CORP",
        departmentLabel: DEPARTMENT_LABELS.MUNICIPAL_CORP,
        authorityName:
          preset?.municipalCorp ?? `${resolvedCity} Municipal Corporation`,
        helpline: preset?.municipalHelpline ?? "155304",
        emergencyHelpline,
        resolvedCity,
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
  authorityName: z.string().trim().min(2).max(140).optional(),
  helpline: z.string().min(2).max(20),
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
  authorityName: string;
  resolvedCity: string;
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
