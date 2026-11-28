import {
  CATEGORY_LABELS,
  CITY_PRESETS,
  IncidentCategory,
  Severity,
} from "@/types/incident";
import { TriageEngineInput, TriageEngineResult } from "./types";

const TANGLISH_LEXICON = [
  "kambi",
  "minsaaram",
  "arunthu",
  "kidakku",
  "theru",
  "munnadi",
  "pakkathula",
  "aaguthu",
  "varuthu",
  "thanni",
  "thengi",
  "nikkuthu",
  "kuzhi",
  "kuzhai",
  "saakkadai",
  "kuppai",
  "vilunthuruchu",
  "vilundhu",
  "saalai",
  "thandavalam",
  "udanjirukku",
  "udanju",
  "eriyala",
  "maram",
  "anna",
  "inga",
  "anga",
  "kitta",
  "romba",
  "puga",
  "thee",
  "kambam",
  "current",
  "road-la",
  "la ",
];

const HINGLISH_LEXICON = [
  "taar",
  "bijli",
  "khamba",
  "patri",
  "toot",
  "tooti",
  "gira",
  "gir",
  "gaya",
  "gayi",
  "paani",
  "jama",
  "bharav",
  "gaddha",
  "naala",
  "gutter",
  "kachra",
  "batti",
  "sadak",
  "paas",
  "saamne",
  "bahar",
  "bhaiya",
  "didi",
  "yahan",
  "wahan",
  "bahut",
  "khatarnak",
  "aag",
  "chingari",
  "phat",
  "bhar",
  "dikh",
  "raha",
  "rahi",
  "hai",
  "ke ",
  "ki ",
];

const MARATHI_LEXICON = ["vij", "khamb", "rasta", "khadda", "padla", "tutle", "dada"];
const TELUGU_LEXICON = ["kambam", "teegalu", "padipoyindi", "neellu", "guntalu"];

const EXTRA_CITIES = [
  "trichy",
  "tiruchirappalli",
  "salem",
  "kochi",
  "kolkata",
  "ahmedabad",
  "jaipur",
  "surat",
  "nagpur",
  "visakhapatnam",
];

function detectLanguage(text: string): string {
  const hasTamilScript = /[\u0B80-\u0BFF]/.test(text);
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hasTelugu = /[\u0C00-\u0C7F]/.test(text);

  if (hasTamilScript && /[a-zA-Z]/.test(text)) return "Tamil / Tanglish (ta-en)";
  if (hasTamilScript) return "Tamil (ta)";
  if (hasDevanagari && /[a-zA-Z]/.test(text)) return "Hindi / Hinglish (hi-en)";
  if (hasDevanagari) return "Hindi (hi)";
  if (hasTelugu) return "Telugu (te)";

  const lower = ` ${text.toLowerCase()} `;
  let tanglishScore = 0;
  let hinglishScore = 0;
  let marathiScore = 0;
  let teluguScore = 0;

  for (const w of TANGLISH_LEXICON) {
    if (lower.includes(w)) tanglishScore += 1;
  }
  for (const w of HINGLISH_LEXICON) {
    if (lower.includes(w)) hinglishScore += 1;
  }
  for (const w of MARATHI_LEXICON) {
    if (lower.includes(w)) marathiScore += 1;
  }
  for (const w of TELUGU_LEXICON) {
    if (lower.includes(w)) teluguScore += 1;
  }

  if (tanglishScore >= 2 && tanglishScore >= hinglishScore) {
    return "Tanglish (ta-en)";
  }
  if (hinglishScore >= 2 && hinglishScore > tanglishScore) {
    return "Hinglish (hi-en)";
  }
  if (marathiScore >= 2) {
    return "Marathi-English (mr-en)";
  }
  if (teluguScore >= 2) {
    return "Telugu-English (te-en)";
  }
  return "Indian English";
}

function classifyCategory(
  lower: string,
  fallback?: IncidentCategory
): { category: IncidentCategory; hasSparking: boolean; hasNegativeSparking: boolean } {
  const hasNegativeSparking =
    /\b(no spark|not sparking|no sparks|illa|illai|spark illa|nahi|chingari nahi)\b/i.test(
      lower
    );
  const hasSparking =
    !hasNegativeSparking &&
    /\b(spark|sparks|sparking|chingari|thee|aag|fire|smoke|puga|dhuan|short circuit|live wire|crackle|electrocution|current)\b/i.test(
      lower
    );

  if (fallback) {
    return { category: fallback, hasSparking, hasNegativeSparking };
  }

  // Railway track checks first
  if (
    /\b(rail|railway|patri|thandavalam|train track|track|level crossing|crossing gate)\b/i.test(
      lower
    ) &&
    /\b(broken|toot|tooti|crack|udanj|damaged|fracture|bent|missing|loose)\b/i.test(
      lower
    )
  ) {
    return { category: "BROKEN_RAILWAY_TRACK", hasSparking, hasNegativeSparking };
  }
  if (/\b(patri|thandavalam|railway track)\b/i.test(lower)) {
    return { category: "BROKEN_RAILWAY_TRACK", hasSparking, hasNegativeSparking };
  }

  // Electrical checks
  const mentionsWire = /\b(wire|kambi|taar|cable|line|conductor|high tension|minsaaram)\b/i.test(
    lower
  );
  const mentionsFallen = /\b(fall|fallen|arunthu|kidakku|snapped|hanging|down|gir|gira|road-la|on road|on the road|touching ground)\b/i.test(
    lower
  );
  const mentionsPole = /\b(pole|khamba|kambam|post|transformer|pillar|tower)\b/i.test(
    lower
  );

  if (mentionsWire && mentionsFallen) {
    return { category: "FALLEN_WIRE", hasSparking, hasNegativeSparking };
  }
  if (
    mentionsPole &&
    /\b(damaged|tilted|leaning|fell|fallen|broken|gira|vilunth|cracked|bent|saanju)\b/i.test(
      lower
    )
  ) {
    return { category: "DAMAGED_POLE", hasSparking, hasNegativeSparking };
  }
  if (
    mentionsWire &&
    /\b(exposed|open|bare|hanging|loose|peeled|spark|shock|box)\b/i.test(lower)
  ) {
    return { category: "EXPOSED_CABLE", hasSparking, hasNegativeSparking };
  }
  if (mentionsWire) {
    return { category: "FALLEN_WIRE", hasSparking, hasNegativeSparking };
  }
  if (mentionsPole) {
    return { category: "DAMAGED_POLE", hasSparking, hasNegativeSparking };
  }

  // Municipal: Sewage / Drainage Overflow
  if (
    /\b(sewage|sewer|drainage|drain|gutter|manhole|saakkadai|kaluvu|naala|ganda paani|overflowing drain|blocked drain)\b/i.test(
      lower
    )
  ) {
    return { category: "SEWAGE_OVERFLOW", hasSparking, hasNegativeSparking };
  }

  // Municipal: Broken Pipe / Water Main Leak
  if (
    /\b(pipe|pipeline|kuzhai|water main|broken pipe|pipe udanj|pipe phat|paani pipe|thanni pipe|burst pipe|leaking pipe)\b/i.test(
      lower
    )
  ) {
    return { category: "WATER_LEAK", hasSparking, hasNegativeSparking };
  }

  // Municipal: Water Stacking / Waterlogging / Stagnation
  if (
    /\b(water stack|water stacking|waterlog|waterlogging|water logging|stagnant|stagnation|flood|flooded|submerged|knee deep|thanni thengi|thanni nikkuthu|paani jama|paani bhar|jal bharav|rainwater)\b/i.test(
      lower
    )
  ) {
    return { category: "WATER_LOGGING", hasSparking, hasNegativeSparking };
  }

  // Generic water leak fallback
  if (/\b(water|paani|thanni|leak|leaking|burst|phat)\b/i.test(lower)) {
    return { category: "WATER_LEAK", hasSparking, hasNegativeSparking };
  }

  // Municipal: Streetlight Outage
  if (
    /\b(streetlight|street light|street lamp|lamp post|theru vilakku|light eriyala|batti band|lights off|dark street)\b/i.test(
      lower
    )
  ) {
    return { category: "STREETLIGHT_OUTAGE", hasSparking, hasNegativeSparking };
  }

  // Municipal: Waste / Garbage / Sanitation Hazard
  if (
    /\b(garbage|trash|waste|rubbish|dump|kuppai|kachra|kooda|sanitation|dead animal)\b/i.test(
      lower
    )
  ) {
    return { category: "GARBAGE_HAZARD", hasSparking, hasNegativeSparking };
  }

  // Municipal: Road Hazard / Pothole / Sinkhole / Fallen Tree
  if (
    /\b(pothole|sinkhole|gaddha|kuzhi|road|sadak|tree|maram|cave in|debris|broken road)\b/i.test(
      lower
    )
  ) {
    return { category: "ROAD_HAZARD", hasSparking, hasNegativeSparking };
  }

  return { category: "OTHER", hasSparking, hasNegativeSparking };
}

function determineSeverity(
  category: IncidentCategory,
  lower: string,
  hasSparking: boolean
): Severity {
  if (category === "FALLEN_WIRE" || category === "BROKEN_RAILWAY_TRACK") {
    return "CRITICAL";
  }
  if (
    hasSparking ||
    /\b(urgent|danger|khatarnak|school|hospital|crowd|traffic|high tension|live|shock|fire|smoke|open manhole|knee deep|chest deep)\b/i.test(
      lower
    )
  ) {
    return "CRITICAL";
  }
  if (
    category === "EXPOSED_CABLE" ||
    category === "DAMAGED_POLE" ||
    category === "SEWAGE_OVERFLOW" ||
    category === "WATER_LOGGING"
  ) {
    return "HIGH";
  }
  if (
    (category === "ROAD_HAZARD" || category === "WATER_LEAK") &&
    /\b(sinkhole|manhole|deep|collapse|big|major|burst|main|flood)\b/i.test(lower)
  ) {
    return "HIGH";
  }
  return "MEDIUM";
}

function cleanLandmarkSegment(raw: string): string {
  return raw
    .replace(/^(?:anna|bhaiya|didi|sir|madam|bro)[,\s]+/i, "")
    .replace(/^(?:the|a|an|this|that)\s+/i, "")
    .replace(/[,.;!?]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function detectCityFromText(text: string): string | null {
  const lower = text.toLowerCase();
  for (const preset of CITY_PRESETS) {
    if (
      lower.includes(preset.name.toLowerCase()) ||
      preset.aliases.some((alias) => lower.includes(alias))
    ) {
      return preset.name;
    }
  }
  for (const extra of EXTRA_CITIES) {
    if (lower.includes(extra)) {
      if (extra === "tiruchirappalli") return "Trichy";
      return extra.charAt(0).toUpperCase() + extra.slice(1);
    }
  }
  return null;
}

function extractSpokenLandmark(text: string): {
  landmark: string | null;
  city: string | null;
} {
  const detectedCity = detectCityFromText(text);

  const patterns: RegExp[] = [
    /(?:\b(?:anna|bhaiya|didi|sir|madam)\b[,\s]+|,\s*|^)([A-Za-z0-9][A-Za-z0-9\s\-&'/]{2,55}?)\s+(?:munnadi|pakkathula|kitta|edhirla)\b/i,
    /(?:\b(?:anna|bhaiya|didi|sir|madam)\b[,\s]+|,\s*|^)([A-Za-z0-9][A-Za-z0-9\s\-&'/]{2,55}?)\s+(?:ke paas|ke saamne|ke samne|ke bahar|ke peeche)\b/i,
    /\b(?:near|opposite|in front of|outside|beside|behind|next to|at)\s+([A-Za-z0-9][A-Za-z0-9\s\-&'/]{2,55}?)(?:,|\.|!|\band\b|\bwith\b|\bthere\b|\bis\b|\bare\b|$)/i,
    /\b([A-Za-z0-9][A-Za-z0-9\s\-']{1,40}\s+(?:Road|Street|Nagar|Colony|Cross|Junction|Signal|Gate\s*\d*|Circle|Market|Hospital|School|College|Temple|Station|Complex|Bridge|Stand|Depot|Crossing|Bypass|Layout|Sector))\b/i,
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match?.[1]) {
      const cleaned = cleanLandmarkSegment(match[1]);
      if (cleaned.length >= 3 && !/^(here|there|road|street|it|this)$/i.test(cleaned)) {
        return { landmark: cleaned, city: detectedCity };
      }
    }
  }

  return { landmark: null, city: detectedCity };
}

function buildFormalEnglishTranslation(
  original: string,
  category: IncidentCategory,
  severity: Severity,
  landmark: string,
  hasSparking: boolean,
  hasNegativeSparking: boolean,
  detectedLanguage: string
): string {
  if (detectedLanguage === "Indian English") {
    return original;
  }

  const locationClause =
    landmark !== "Unspecified nearby landmark"
      ? `near ${landmark}`
      : "at the reported location";

  const sparkClause = hasSparking
    ? " Active electrical sparking/arcing is reported."
    : hasNegativeSparking
      ? " No sparking is currently observed."
      : "";

  const urgencyPrefix = severity === "CRITICAL" ? "Urgent public safety hazard: " : "";

  switch (category) {
    case "FALLEN_WIRE":
      return `${urgencyPrefix}A fallen electrical power line has snapped onto the roadway ${locationClause}.${sparkClause} Immediate isolation and crew dispatch requested.`;
    case "EXPOSED_CABLE":
      return `${urgencyPrefix}An exposed live electrical cable is hanging/open ${locationClause}.${sparkClause} Urgent inspection requested.`;
    case "DAMAGED_POLE":
      return `${urgencyPrefix}A utility pole is structurally damaged or leaning dangerously ${locationClause}.${sparkClause} Utility line crew inspection required.`;
    case "BROKEN_RAILWAY_TRACK":
      return `${urgencyPrefix}A fractured or broken railway track rail has been sighted ${locationClause}. Immediate railway control verification and train caution order required.`;
    case "WATER_LEAK":
      return `A broken water supply pipe is leaking heavily ${locationClause}. Immediate municipal water supply valve isolation and pipe repair requested.`;
    case "WATER_LOGGING":
      return `Severe rainwater/water stacking (stagnation) is blocking movement ${locationClause}. Municipal stormwater drainage pumping and desilting crew requested.`;
    case "SEWAGE_OVERFLOW":
      return `An overflowing sewage drain / open manhole hazard is reported ${locationClause}. Urgent municipal sanitation and jetting crew dispatch requested.`;
    case "ROAD_HAZARD":
      return `A dangerous roadway hazard (sinkhole/pothole/obstruction) is reported ${locationClause}. Municipal road maintenance barricading requested.`;
    case "STREETLIGHT_OUTAGE":
      return `Streetlights are non-functional creating an unsafe dark stretch ${locationClause}. Municipal electrical maintenance inspection requested.`;
    case "GARBAGE_HAZARD":
      return `Accumulated solid waste / sanitation blockage is reported ${locationClause}. Municipal conservancy clearance requested.`;
    case "OTHER":
      return `A municipal civic hazard is reported ${locationClause}. Original statement: "${original}"`;
  }
}

function buildSafetyAdvice(
  category: IncidentCategory,
  hasSparking: boolean,
  detectedLanguage: string
): string {
  const isTamilFlavor =
    detectedLanguage.toLowerCase().includes("tamil") ||
    detectedLanguage.includes("Tanglish");
  const isHindiFlavor =
    detectedLanguage.toLowerCase().includes("hindi") ||
    detectedLanguage.includes("Hinglish");

  switch (category) {
    case "FALLEN_WIRE":
    case "EXPOSED_CABLE": {
      const base =
        "Stay at least 10 meters away from the wire and nearby water puddles. Warn pedestrians and vehicles not to cross, and never touch any metal fence or pole nearby.";
      if (isTamilFlavor) {
        return `${base} (கம்பியிலிருந்து 10 மீட்டர் தள்ளி இருங்கள்; யாரையும் அருகே செல்ல விடாதீர்கள்.)`;
      }
      if (isHindiFlavor) {
        return `${base} (तार से कम से कम 10 मीटर दूर रहें और दूसरों को भी रोकें।)`;
      }
      return base;
    }
    case "DAMAGED_POLE": {
      const base = hasSparking
        ? "Keep at least 10 meters clear of the leaning pole and sparking wires. Alert bystanders to cross to the opposite side."
        : "Keep clear of the tilted pole base and avoid standing or parking under sagging overhead cables.";
      if (isTamilFlavor) {
        return `${base} (சாய்ந்த மின்கம்பத்தின் அருகே நிற்காதீர்கள்.)`;
      }
      if (isHindiFlavor) {
        return `${base} (झुके हुए खंभे और लटकते तारों से दूर रहें।)`;
      }
      return base;
    }
    case "BROKEN_RAILWAY_TRACK": {
      const base =
        "Step completely clear of the railway tracks immediately. Alert the nearest level-crossing gatekeeper or station master and call 139 right away.";
      if (isTamilFlavor) {
        return `${base} (தண்டவாளத்திலிருந்து விலகி உடனே கேட் கீப்பரிடம் அல்லது 139-க்கு தகவல் தெரிவிக்கவும்.)`;
      }
      if (isHindiFlavor) {
        return `${base} (पटरी से तुरंत दूर हटें और नजदीकी गेटमैन या 139 पर सूचना दें।)`;
      }
      return base;
    }
    case "WATER_LEAK": {
      const base =
        "Avoid wading near the burst pipe jet or undermined road edges, and watch out for nearby electrical junction boxes.";
      if (isTamilFlavor) {
        return `${base} (உடைந்த குழாய் மற்றும் மின் பெட்டிகளுக்கு அருகே செல்லாதீர்கள்.)`;
      }
      if (isHindiFlavor) {
        return `${base} (फूटे पाइप और पास के बिजली बॉक्स से दूर रहें।)`;
      }
      return base;
    }
    case "WATER_LOGGING": {
      const base =
        "Do not walk or drive through deep stagnant water—hidden potholes, open manholes, or submerged live cables may be beneath the surface.";
      if (isTamilFlavor) {
        return `${base} (தேங்கிய நீரில் நடக்கவோ வாகனம் ஓட்டவோ வேண்டாம்; மின்கம்பங்கள் அருகே எச்சரிக்கையாக இருங்கள்.)`;
      }
      if (isHindiFlavor) {
        return `${base} (जमे हुए पानी में न जाएं—नीचे खुले मैनहोल या बिजली के तार हो सकते हैं।)`;
      }
      return base;
    }
    case "SEWAGE_OVERFLOW":
      return "Keep clear of overflowing drains and open manholes, especially with children or two-wheelers; mark the spot safely from the footpath.";
    case "ROAD_HAZARD":
      return "Stay on the pedestrian footpath away from traffic flow and warn approaching two-wheelers if visibility is low.";
    case "STREETLIGHT_OUTAGE":
      return "Use well-lit main walkways and wear visible clothing or flashlight when crossing the unlit stretch.";
    case "GARBAGE_HAZARD":
      return "Keep clear of burning or obstructing waste piles and avoid blocking emergency vehicle access.";
    case "OTHER":
      return "Keep a safe distance from the hazard zone and guide bystanders away until authorities arrive.";
  }
}

export function runLocalTriage(input: TriageEngineInput): TriageEngineResult {
  const combinedTranscript = input.clarificationAnswer?.trim()
    ? `${input.previousTranscript?.trim() || input.transcript.trim()} — ${input.clarificationAnswer.trim()}`
    : input.transcript.trim();

  const cleanedText = combinedTranscript.replace(/\s+/g, " ").trim();
  const alphaNumericCount = cleanedText.replace(/[^a-zA-Z0-9\u0900-\u0DFF]/g, "").length;

  const highNoiseFloor =
    input.noiseLevelDb !== undefined &&
    input.noiseLevelDb > -12 &&
    alphaNumericCount < 16;

  const gibberishNoise =
    /\b(inaudible|static|noise only|traffic horn|unintelligible)\b/i.test(cleanedText) ||
    alphaNumericCount < 5;

  if ((input.simulateNoise || highNoiseFloor || gibberishNoise) && !input.fallbackCategory) {
    return {
      mode: "local-demo",
      transcriptOriginal: cleanedText || "[High background traffic noise — speech unclear]",
      transcriptEnglish: input.translateToEnglish
        ? "Audio too noisy to transcribe reliably."
        : null,
      translatedToEnglish: input.translateToEnglish,
      detectedLanguage: "Unclear (High Ambient Noise)",
      category: "OTHER",
      severity: "HIGH",
      landmarkExtracted: input.landmarkHint?.trim() || "Unspecified location",
      detectedCity: input.cityHint?.trim() || null,
      summary: "Speech obscured by high background noise.",
      safetyAdvice:
        "Move away from heavy traffic or loud machinery, or tap one of the quick hazard icons below to report immediately.",
      confidence: 0.38,
      isTooNoisy: true,
      needsClarification: false,
      clarificationQuestion: null,
    };
  }

  const detectedLanguage = detectLanguage(cleanedText);
  const lower = cleanedText.toLowerCase();
  const { category, hasSparking, hasNegativeSparking } = classifyCategory(
    lower,
    input.fallbackCategory
  );
  const severity = determineSeverity(category, lower, hasSparking);
  const spoken = extractSpokenLandmark(cleanedText);
  const hasSpokenLandmark = Boolean(spoken.landmark);
  const landmarkExtracted =
    spoken.landmark || input.landmarkHint?.trim() || "Unspecified nearby landmark";
  const detectedCity = spoken.city || input.cityHint?.trim() || null;

  const isSecondTurn = Boolean(input.clarificationAnswer?.trim());
  const missingSparkingInfoOnElectrical =
    (category === "DAMAGED_POLE" || category === "EXPOSED_CABLE") &&
    !hasSparking &&
    !hasNegativeSparking;

  const missingLandmark = !hasSpokenLandmark && !input.landmarkHint?.trim();

  let needsClarification = false;
  let clarificationQuestion: string | null = null;

  if (!isSecondTurn && !input.fallbackCategory) {
    if (category === "DAMAGED_POLE" && missingLandmark && missingSparkingInfoOnElectrical) {
      needsClarification = true;
      clarificationQuestion =
        "Got it—a damaged pole. Is any wire sparking, and what is the nearest landmark?";
    } else if (missingLandmark) {
      needsClarification = true;
      clarificationQuestion = `Understood—this looks like a ${CATEGORY_LABELS[category].toLowerCase()}. What is the nearest street, junction, or landmark?`;
    } else if (category === "DAMAGED_POLE" && missingSparkingInfoOnElectrical) {
      needsClarification = true;
      clarificationQuestion = `Got it—a damaged pole near ${landmarkExtracted}. Is any wire sparking or hanging low?`;
    }
  }

  const transcriptEnglish = input.translateToEnglish
    ? buildFormalEnglishTranslation(
        cleanedText,
        category,
        severity,
        landmarkExtracted,
        hasSparking,
        hasNegativeSparking,
        detectedLanguage
      )
    : null;

  const summary = `${hasSparking ? "Sparking " : ""}${CATEGORY_LABELS[category]} near ${landmarkExtracted}`;
  const safetyAdvice = buildSafetyAdvice(category, hasSparking, detectedLanguage);

  const confidence = input.fallbackCategory
    ? 0.91
    : needsClarification
      ? 0.72
      : hasSpokenLandmark
        ? 0.93
        : 0.84;

  return {
    mode: "local-demo",
    transcriptOriginal: cleanedText,
    transcriptEnglish,
    translatedToEnglish: input.translateToEnglish,
    detectedLanguage,
    category,
    severity,
    landmarkExtracted,
    detectedCity,
    summary,
    safetyAdvice,
    confidence,
    isTooNoisy: false,
    needsClarification,
    clarificationQuestion,
  };
}
