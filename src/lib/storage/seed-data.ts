import { Incident } from "@/types/incident";

const now = Date.now();
const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

export const SEED_INCIDENTS: Incident[] = [
  {
    id: "8d62196f-9e42-4b0e-a163-0b1f6c7a4821",
    trackingCode: "TT-4821",
    category: "FALLEN_WIRE",
    severity: "CRITICAL",
    department: "ELECTRICITY_BOARD",
    authorityName: "TANGEDCO — Coimbatore Circle",
    helpline: "1912",
    emergencyHelpline: "112",
    status: "DISPATCHED",
    createdAt: minsAgo(48),
    updatedAt: minsAgo(22),
    location: {
      lat: 11.0183,
      lng: 76.9725,
      landmark: "Crosscut Road near Karpagam Complex, Gandhipuram",
      city: "Coimbatore",
      gpsCaptured: true,
    },
    transcriptOriginal:
      "Anna, Crosscut Road Karpagam Complex munnadi high tension current kambi arunthu road-la kidakku, sparks varuthu!",
    transcriptEnglish:
      "Sir, a high-tension electrical wire has snapped and fallen onto the road in front of Karpagam Complex on Crosscut Road, with active sparking.",
    translatedToEnglish: true,
    detectedLanguage: "Tanglish (ta-en)",
    summary:
      "Live sparking electrical wire fallen on roadway near Karpagam Complex, Crosscut Road.",
    safetyAdvice:
      "Stay at least 10 meters away from the fallen wire and puddles, and warn pedestrians and vehicles to stay back. (கம்பியிலிருந்து 10 மீட்டர் தள்ளி இருங்கள்.)",
    confidence: 0.94,
    analysisMode: "local-demo",
    audioFilename: null,
    photoFilename: null,
    auditLog: [
      {
        status: "REPORTED",
        note: "Voice report submitted by citizen and routed to Electricity Board (DISCOM).",
        actor: "TellTown Voice Triage",
        timestamp: minsAgo(48),
      },
      {
        status: "VERIFIED",
        note: "Feeder line shutdown initiated; hazard confirmed via feeder telemetry.",
        actor: "Control Room Duty Officer",
        timestamp: minsAgo(36),
      },
      {
        status: "DISPATCHED",
        note: "TANGEDCO Gandhipuram Rapid Line Crew dispatched with insulated boom van.",
        actor: "Control Room Duty Officer",
        timestamp: minsAgo(22),
      },
    ],
  },
  {
    id: "5c813f20-4169-4fd8-b29c-92da8b314822",
    trackingCode: "TT-4822",
    category: "BROKEN_RAILWAY_TRACK",
    severity: "CRITICAL",
    department: "INDIAN_RAILWAYS",
    authorityName: "Southern Railway — Chennai Division",
    helpline: "139",
    emergencyHelpline: "112",
    status: "VERIFIED",
    createdAt: minsAgo(31),
    updatedAt: minsAgo(15),
    location: {
      lat: 13.1075,
      lng: 80.2442,
      landmark: "Perambur Carriage Works Level Crossing Gate 4",
      city: "Chennai",
      gpsCaptured: true,
    },
    transcriptOriginal:
      "Bhaiya Perambur level crossing gate 4 ke paas rail ki patri tooti hui hai, crack dikh raha hai!",
    transcriptEnglish:
      "Urgent: Near Perambur level crossing gate 4, a railway track rail fracture/crack is visible on the line.",
    translatedToEnglish: true,
    detectedLanguage: "Hinglish (hi-en)",
    summary:
      "Broken railway track fracture reported near Perambur Level Crossing Gate 4.",
    safetyAdvice:
      "Stay completely clear of the railway track, alert the level-crossing gatekeeper immediately, and dial 139. (पटरी से दूर रहें और तुरंत गेटमैन को सूचित करें।)",
    confidence: 0.92,
    analysisMode: "local-demo",
    audioFilename: null,
    photoFilename: null,
    auditLog: [
      {
        status: "REPORTED",
        note: "Voice report submitted by citizen and routed to Indian Railways Emergency Desk.",
        actor: "TellTown Voice Triage",
        timestamp: minsAgo(31),
      },
      {
        status: "VERIFIED",
        note: "Section Signal Master alerted; caution order placed on Up-Line.",
        actor: "Southern Railway Control",
        timestamp: minsAgo(15),
      },
    ],
  },
  {
    id: "f42198a3-1e7b-4f88-90d4-6b3e11c84823",
    trackingCode: "TT-4823",
    category: "DAMAGED_POLE",
    severity: "HIGH",
    department: "ELECTRICITY_BOARD",
    authorityName: "BESCOM — Bengaluru",
    helpline: "1912",
    emergencyHelpline: null,
    status: "REPORTED",
    createdAt: minsAgo(14),
    updatedAt: minsAgo(14),
    location: {
      lat: 12.9352,
      lng: 77.6245,
      landmark: "80 Feet Road near Sony World Signal, Koramangala",
      city: "Bengaluru",
      gpsCaptured: true,
    },
    transcriptOriginal:
      "An electric transformer pole is tilted dangerously toward the footpath near Sony World Signal and the cables are sagging low.",
    transcriptEnglish:
      "An electric transformer pole is tilted dangerously toward the footpath near Sony World Signal and the cables are sagging low.",
    translatedToEnglish: true,
    detectedLanguage: "Indian English",
    summary:
      "Tilted utility transformer pole with low-sagging overhead cables near Sony World Signal.",
    safetyAdvice:
      "Keep clear of the tilted pole base and avoid passing underneath the low-hanging cables.",
    confidence: 0.89,
    analysisMode: "local-demo",
    audioFilename: null,
    photoFilename: null,
    auditLog: [
      {
        status: "REPORTED",
        note: "Voice report submitted by citizen and queued for BESCOM line inspection.",
        actor: "TellTown Voice Triage",
        timestamp: minsAgo(14),
      },
    ],
  },
  {
    id: "294e1c7b-3f55-4b11-8e62-33d4b8e74824",
    trackingCode: "TT-4824",
    category: "WATER_LEAK",
    severity: "MEDIUM",
    department: "MUNICIPAL_CORP",
    authorityName: "Municipal Corporation of Delhi (MCD / NDMC)",
    helpline: "155305",
    emergencyHelpline: null,
    status: "RESOLVED",
    createdAt: minsAgo(210),
    updatedAt: minsAgo(65),
    location: {
      lat: 28.6315,
      lng: 77.2167,
      landmark: "Outer Circle Block B, Connaught Place",
      city: "New Delhi",
      gpsCaptured: true,
    },
    transcriptOriginal:
      "Connaught Place B Block ke bahar main paani ki pipeline phat gayi hai, poora road bhar gaya hai.",
    transcriptEnglish:
      "A main water supply pipeline has burst outside Connaught Place Block B, flooding the roadway.",
    translatedToEnglish: true,
    detectedLanguage: "Hinglish (hi-en)",
    summary:
      "Burst main water pipeline causing road flooding outside Connaught Place Block B.",
    safetyAdvice:
      "Avoid wading through deep pooled water near roadside electrical junction boxes and watch for road subsidence.",
    confidence: 0.91,
    analysisMode: "local-demo",
    audioFilename: null,
    photoFilename: null,
    auditLog: [
      {
        status: "REPORTED",
        note: "Citizen report logged and routed to Municipal Corporation Water Wing.",
        actor: "TellTown Voice Triage",
        timestamp: minsAgo(210),
      },
      {
        status: "VERIFIED",
        note: "Valve isolation verified by NDMC zone supervisor.",
        actor: "NDMC Central Desk",
        timestamp: minsAgo(175),
      },
      {
        status: "DISPATCHED",
        note: "Emergency pipe-clamp crew dispatched to Block B Outer Circle.",
        actor: "NDMC Central Desk",
        timestamp: minsAgo(140),
      },
      {
        status: "RESOLVED",
        note: "Main line valve sealed, collar clamp installed, and carriageway cleared.",
        actor: "NDMC Field Engineer",
        timestamp: minsAgo(65),
      },
    ],
  },
];
