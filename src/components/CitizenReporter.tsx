"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Construction,
  Copy,
  Droplets,
  Globe,
  Keyboard,
  Loader2,
  MapPin,
  Mic,
  Navigation,
  RefreshCw,
  Send,
  Square,
  TrainFront,
  UtilityPole,
  Volume2,
  Waves,
  X,
  Zap,
} from "lucide-react";
import { useVoiceReporter } from "@/hooks/useVoiceReporter";
import {
  AnalysisMode,
  CATEGORY_LABELS,
  CITY_PRESETS,
  DEPARTMENT_LABELS,
  IncidentCategory,
  Severity,
  getRoutingForCategory,
} from "@/types/incident";
import { AudioVisualizer } from "./AudioVisualizer";
import { LocationPicker } from "./LocationPicker";
import { SafetyBanner } from "./SafetyBanner";
import { TopNav } from "./TopNav";
import { TrackingTimeline } from "./TrackingTimeline";

interface CitizenReporterProps {
  initialMode: AnalysisMode;
}

export function CitizenReporter({ initialMode }: CitizenReporterProps) {
  const {
    step,
    muted,
    setMuted,
    translateToEnglish,
    setTranslateToEnglish,
    liveTranscript,
    noiseDb,
    analyserNode,
    gps,
    setGps,
    gpsStatus,
    requestGps,
    analysis,
    editableCategory,
    setEditableCategory,
    editableSeverity,
    setEditableSeverity,
    editableLandmark,
    setEditableLandmark,
    editableEnglishText,
    setEditableEnglishText,
    clarificationBaseTranscript,
    errorMessage,
    submittedIncident,
    isSubmitting,
    isVoiceConfirming,
    speakText,
    startListening,
    stopListeningAndAnalyze,
    runAnalysisRequest,
    toggleTranslateDuringVerify,
    submitVerifiedIncident,
    listenForVoiceConfirmation,
    resetToIdle,
  } = useVoiceReporter();

  const [showTypeBox, setShowTypeBox] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [clarificationText, setClarificationText] = useState("");
  const [showMapDrawer, setShowMapDrawer] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const liveMode: AnalysisMode = analysis?.mode ?? initialMode;

  const handleQuickHazard = (category: IncidentCategory) => {
    const preset = CITY_PRESETS.find((c) => c.name === gps.city) ?? CITY_PRESETS[0];
    const seedPhrases: Record<IncidentCategory, string> = {
      FALLEN_WIRE: `Fallen electrical wire sparking on road near ${preset.defaultLandmark}`,
      DAMAGED_POLE: `Damaged utility pole leaning dangerously near ${preset.defaultLandmark}`,
      BROKEN_RAILWAY_TRACK: `Broken railway track fracture sighted near ${preset.defaultLandmark}`,
      EXPOSED_CABLE: `Exposed hanging electrical cable near ${preset.defaultLandmark}`,
      WATER_LEAK: `Broken water supply pipe leaking heavily near ${preset.defaultLandmark}`,
      WATER_LOGGING: `Heavy water stacking and road waterlogging near ${preset.defaultLandmark}`,
      SEWAGE_OVERFLOW: `Overflowing sewage drain and open manhole near ${preset.defaultLandmark}`,
      ROAD_HAZARD: `Dangerous road sinkhole hazard near ${preset.defaultLandmark}`,
      STREETLIGHT_OUTAGE: `Streetlights out leaving road dark near ${preset.defaultLandmark}`,
      GARBAGE_HAZARD: `Uncollected waste pile blocking roadway near ${preset.defaultLandmark}`,
      OTHER: `Public municipal hazard reported near ${preset.defaultLandmark}`,
    };
    void runAnalysisRequest({
      transcript: seedPhrases[category],
      fallbackCategory: category,
      landmarkHint: preset.defaultLandmark,
      cityHint: gps.city,
    });
  };

  const handleDemoScenario = (
    scenario:
      | "tanglish"
      | "hinglish-rail"
      | "incomplete-pole"
      | "noisy"
      | "municipal-water"
  ) => {
    if (scenario === "tanglish") {
      setGps({
        lat: 11.0183,
        lng: 76.9725,
        city: "Coimbatore",
        gpsCaptured: true,
      });
      void runAnalysisRequest({
        transcript:
          "Anna, Crosscut Road Bus Stand munnadi current kambi arunthu kidakku, sparks varuthu!",
        cityHint: "Coimbatore",
      });
      return;
    }

    if (scenario === "hinglish-rail") {
      setGps({
        lat: 13.1075,
        lng: 80.2442,
        city: "Chennai",
        gpsCaptured: true,
      });
      void runAnalysisRequest({
        transcript:
          "Bhaiya Perambur Gate 4 ke paas rail ki patri tooti hui hai, crack dikh raha hai!",
        cityHint: "Chennai",
      });
      return;
    }

    if (scenario === "incomplete-pole") {
      setGps({
        lat: 12.9352,
        lng: 77.6245,
        city: "Bengaluru",
        gpsCaptured: false,
      });
      setClarificationText("");
      void runAnalysisRequest({
        transcript: "A utility pole fell down",
        cityHint: "Bengaluru",
      });
      return;
    }

    if (scenario === "municipal-water") {
      setGps({
        lat: 12.9815,
        lng: 80.218,
        city: "Chennai",
        gpsCaptured: true,
      });
      void runAnalysisRequest({
        transcript:
          "Anna, Velachery Bypass munnadi romba thanni thengi irukku, water pipe udanjirukku!",
        cityHint: "Chennai",
      });
      return;
    }

    void runAnalysisRequest({
      transcript: "hiss traffic horn unintelligible",
      simulateNoise: true,
    });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      alert("Photo must be 4 MB or smaller.");
      return;
    }
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
  };

  const handleCopyTracking = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const activeRouting = getRoutingForCategory(
    editableCategory,
    editableSeverity,
    gps.city,
    gps.lat,
    gps.lng
  );

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <TopNav
        mode={liveMode}
        activeRoute="citizen"
        muted={muted}
        onToggleMute={() => setMuted((prev) => !prev)}
        maxWidthClass="max-w-md"
      />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-5">
        {/* IDLE & LISTENING PRIMARY SCREEN */}
        {(step === "IDLE" || step === "LISTENING") && (
          <div className="flex flex-1 flex-col justify-between gap-5">
            <div className="space-y-4">
              {/* Primary 1-line Voice Prompt */}
              <div className="text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-border-civic bg-surface px-3 py-1 text-[11px] font-semibold text-ink-secondary">
                  <MapPin className="h-3 w-3 text-hazard-red shrink-0" />
                  <select
                    aria-label="Select city for local municipal routing"
                    value={
                      CITY_PRESETS.some((c) => c.name === gps.city)
                        ? gps.city
                        : "__custom__"
                    }
                    onChange={(e) => {
                      const preset = CITY_PRESETS.find(
                        (c) => c.name === e.target.value
                      );
                      if (preset) {
                        setGps({
                          lat: preset.lat,
                          lng: preset.lng,
                          city: preset.name,
                          gpsCaptured: false,
                        });
                      }
                    }}
                    className="bg-transparent font-semibold text-ink-primary focus:outline-none cursor-pointer"
                  >
                    {CITY_PRESETS.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    {!CITY_PRESETS.some((c) => c.name === gps.city) && (
                      <option value="__custom__">{gps.city}</option>
                    )}
                  </select>
                  <span className="text-border-civic">•</span>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        "TellTown is listening. Tell me what hazard you see and where you are."
                      )
                    }
                    className="inline-flex items-center gap-1 text-dispatch-blue hover:underline"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>Hear prompt</span>
                  </button>
                </div>

                <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink-primary">
                  {step === "LISTENING"
                    ? "Listening… describe the hazard"
                    : "Tell me what hazard you see and where you are."}
                </h1>
                <p className="mt-1 text-xs font-medium text-ink-secondary">
                  Speak in English, Tamil, Tanglish, Hindi, Hinglish, Telugu, or Marathi.
                </p>
              </div>

              {/* 128px Tactile Circular Mic Button */}
              <div className="flex flex-col items-center justify-center py-3">
                <div className="relative flex items-center justify-center">
                  {step === "LISTENING" && (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute h-36 w-36 rounded-full border-2 border-hazard-red/50 animate-pulse-ring"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute h-36 w-36 rounded-full border border-hazard-red/35 animate-pulse-ring-delay"
                      />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      step === "LISTENING"
                        ? stopListeningAndAnalyze()
                        : void startListening(false)
                    }
                    aria-label={
                      step === "LISTENING"
                        ? "Stop recording and analyze hazard"
                        : "Tap to speak hazard report"
                    }
                    className={`relative z-10 flex h-32 w-32 flex-col items-center justify-center rounded-full border-4 border-white text-white shadow-lg civic-transition active:scale-95 ${
                      step === "LISTENING"
                        ? "bg-ink-primary hover:bg-neutral-800"
                        : "bg-hazard-red hover:bg-red-700"
                    }`}
                  >
                    {step === "LISTENING" ? (
                      <>
                        <Square className="h-9 w-9 fill-white" />
                        <span className="mt-1.5 text-xs font-bold uppercase tracking-wider">
                          Tap to Stop
                        </span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-10 w-10" />
                        <span className="mt-1.5 text-xs font-bold uppercase tracking-wider">
                          Tap to Speak
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {step === "LISTENING" && (
                  <div className="mt-4 w-full rounded-xl border border-border-civic bg-surface p-3 text-center">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                      Live Speech Preview
                    </div>
                    <p className="mt-1 min-h-[20px] text-sm font-medium text-ink-primary">
                      {liveTranscript || "Listening for voice input…"}
                    </p>
                  </div>
                )}
              </div>

              {/* 60fps HTML5 Canvas Waveform & dBFS Meter */}
              <AudioVisualizer
                isListening={step === "LISTENING"}
                analyserNode={analyserNode}
                noiseDb={noiseDb}
              />

              {/* User's Optional Translation Preference */}
              <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-civic bg-surface px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Globe className="h-4 w-4 shrink-0 text-dispatch-blue" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink-primary">
                      Translate complaint to formal English for authorities
                    </div>
                    <div className="text-[11px] text-ink-secondary">
                      {translateToEnglish
                        ? "Sends both original speech & English filing"
                        : "Files purely in your original language"}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={translateToEnglish}
                  onChange={(e) => setTranslateToEnglish(e.target.checked)}
                  className="h-5 w-5 shrink-0 accent-dispatch-blue rounded cursor-pointer"
                />
              </label>

              {/* 3 Quick-Tap Fallback Hazard Chips */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                    Quick Hazard Report
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTypeBox((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-dispatch-blue hover:underline"
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                    <span>{showTypeBox ? "Hide keyboard" : "Type instead"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickHazard("FALLEN_WIRE")}
                    className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border border-border-civic bg-surface px-2 py-2.5 text-xs font-bold text-ink-primary civic-transition hover:border-hazard-red hover:bg-red-50/40"
                  >
                    <Zap className="h-4 w-4 text-hazard-red" />
                    <span>Fallen Wire</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickHazard("DAMAGED_POLE")}
                    className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border border-border-civic bg-surface px-2 py-2.5 text-xs font-bold text-ink-primary civic-transition hover:border-hazard-amber hover:bg-amber-50/40"
                  >
                    <UtilityPole className="h-4 w-4 text-hazard-amber" />
                    <span>Damaged Pole</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickHazard("BROKEN_RAILWAY_TRACK")}
                    className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border border-border-civic bg-surface px-2 py-2.5 text-xs font-bold text-ink-primary civic-transition hover:border-dispatch-blue hover:bg-blue-50/40"
                  >
                    <TrainFront className="h-4 w-4 text-dispatch-blue" />
                    <span>Broken Track</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickHazard("WATER_LEAK")}
                    className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border border-border-civic bg-surface px-2 py-2.5 text-xs font-bold text-ink-primary civic-transition hover:border-dispatch-blue hover:bg-blue-50/40"
                  >
                    <Droplets className="h-4 w-4 text-dispatch-blue" />
                    <span>Broken Pipe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickHazard("WATER_LOGGING")}
                    className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border border-border-civic bg-surface px-2 py-2.5 text-xs font-bold text-ink-primary civic-transition hover:border-civic-teal hover:bg-teal-50/40"
                  >
                    <Waves className="h-4 w-4 text-civic-teal" />
                    <span>Water Stacking</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickHazard("SEWAGE_OVERFLOW")}
                    className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border border-border-civic bg-surface px-2 py-2.5 text-xs font-bold text-ink-primary civic-transition hover:border-hazard-amber hover:bg-amber-50/40"
                  >
                    <Construction className="h-4 w-4 text-hazard-amber" />
                    <span>Drain / Road</span>
                  </button>
                </div>
              </div>

              {/* Type Instead Inline Box */}
              {showTypeBox && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!typedText.trim()) return;
                    void runAnalysisRequest({ transcript: typedText.trim() });
                  }}
                  className="rounded-xl border border-border-civic bg-surface p-3 space-y-2"
                >
                  <textarea
                    rows={2}
                    value={typedText}
                    onChange={(e) => setTypedText(e.target.value)}
                    placeholder="Type in Tanglish, Hinglish, Hindi, Tamil, or English (e.g., Current kambi arunthu kidakku near Bus Stand)…"
                    className="w-full rounded-lg border border-border-civic bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/70"
                  />
                  <button
                    type="submit"
                    disabled={!typedText.trim()}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-ink-primary px-4 py-2 text-sm font-bold text-white civic-transition hover:bg-neutral-800 disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                    <span>Analyze Hazard Report</span>
                  </button>
                </form>
              )}
            </div>

            {/* Evaluator Demo Scenarios Drawer */}
            <section
              aria-label="Instant Demo Scenarios"
              className="rounded-xl border border-border-civic bg-surface p-3.5"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                  Demo Scenarios (No Mic Required)
                </span>
                <span className="font-mono text-[10px] font-semibold text-ink-secondary">
                  1-Click Test
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDemoScenario("tanglish")}
                  className="min-h-[44px] rounded-lg border border-border-civic bg-canvas px-2.5 py-2 text-left text-xs font-semibold text-ink-primary civic-transition hover:border-hazard-red"
                >
                  1. Tanglish Sparking Wire
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoScenario("hinglish-rail")}
                  className="min-h-[44px] rounded-lg border border-border-civic bg-canvas px-2.5 py-2 text-left text-xs font-semibold text-ink-primary civic-transition hover:border-dispatch-blue"
                >
                  2. Hinglish Broken Track
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoScenario("incomplete-pole")}
                  className="min-h-[44px] rounded-lg border border-border-civic bg-canvas px-2.5 py-2 text-left text-xs font-semibold text-ink-primary civic-transition hover:border-hazard-amber"
                >
                  3. Incomplete Pole
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoScenario("noisy")}
                  className="min-h-[44px] rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-left text-xs font-semibold text-amber-900 civic-transition hover:border-hazard-amber"
                >
                  4. Simulate Noisy Audio
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoScenario("municipal-water")}
                  className="col-span-2 min-h-[44px] rounded-lg border border-teal-200 bg-teal-50/60 px-2.5 py-2 text-left text-xs font-semibold text-teal-950 civic-transition hover:border-civic-teal"
                >
                  5. Chennai Water Stacking + Broken Pipe (GCC Municipal)
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ANALYZING LOADING STATE */}
        {step === "ANALYZING" && (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border-civic bg-surface">
              <Loader2 className="h-8 w-8 animate-spin text-hazard-red" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-ink-primary">
              Analyzing safety hazard…
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Detecting language, assessing severity, and selecting department routing.
            </p>
          </div>
        )}

        {/* CLARIFYING LOOP */}
        {step === "CLARIFYING" && analysis && (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                Quick Clarification Needed
              </div>
              <p className="mt-1.5 text-base font-bold leading-snug text-ink-primary">
                {analysis.clarificationQuestion}
              </p>
              <p className="mt-1.5 text-xs text-ink-secondary">
                Heard so far:{" "}
                <span className="font-medium text-ink-primary">
                  &ldquo;{analysis.transcriptOriginal}&rdquo;
                </span>
              </p>
            </div>

            <div className="flex justify-center py-2">
              <button
                type="button"
                onClick={() => void startListening(true)}
                className="flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-white bg-hazard-red text-white shadow-md civic-transition hover:bg-red-700"
              >
                <Mic className="h-7 w-7" />
                <span className="mt-1 text-[11px] font-bold uppercase">
                  Reply
                </span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!clarificationText.trim()) return;
                void runAnalysisRequest({
                  previousTranscript: clarificationBaseTranscript,
                  clarificationAnswer: clarificationText.trim(),
                });
              }}
              className="rounded-xl border border-border-civic bg-surface p-3.5 space-y-2.5"
            >
              <label className="block text-xs font-bold text-ink-primary">
                Or type your answer:
              </label>
              <input
                type="text"
                value={clarificationText}
                onChange={(e) => setClarificationText(e.target.value)}
                placeholder="e.g., Yes wire is sparking near Koramangala BDA Complex"
                className="w-full min-h-[44px] rounded-lg border border-border-civic bg-canvas px-3 py-2 text-sm text-ink-primary"
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    void runAnalysisRequest({
                      previousTranscript: clarificationBaseTranscript,
                      clarificationAnswer:
                        "Yes, a wire is sparking near Koramangala BDA Complex",
                    })
                  }
                  className="rounded-lg border border-border-civic bg-canvas px-2.5 py-1.5 text-[11px] font-semibold text-ink-primary hover:border-hazard-red"
                >
                  &ldquo;Sparking near BDA Complex&rdquo;
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void runAnalysisRequest({
                      previousTranscript: clarificationBaseTranscript,
                      clarificationAnswer:
                        "No sparks, leaning near Indiranagar 100 Feet Road",
                    })
                  }
                  className="rounded-lg border border-border-civic bg-canvas px-2.5 py-1.5 text-[11px] font-semibold text-ink-primary hover:border-dispatch-blue"
                >
                  &ldquo;No sparks, near 100 Feet Road&rdquo;
                </button>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={!clarificationText.trim()}
                  className="flex-1 min-h-[48px] rounded-lg bg-ink-primary px-4 py-2 text-sm font-bold text-white civic-transition hover:bg-neutral-800 disabled:opacity-40"
                >
                  Continue to Verify
                </button>
                <button
                  type="button"
                  onClick={resetToIdle}
                  className="min-h-[48px] rounded-lg border border-border-civic bg-surface px-4 py-2 text-sm font-semibold text-ink-secondary hover:text-ink-primary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ERROR RECOVERY (NOISY AUDIO / PERMISSION DENIED) */}
        {step === "ERROR_RECOVERY" && (
          <div className="space-y-4">
            <div
              role="alert"
              className="rounded-xl border border-amber-400 bg-amber-50 p-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-hazard-amber" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-extrabold text-ink-primary">
                      Could Not Process Audio Clearly
                    </h2>
                    {analysis && (
                      <span className="rounded bg-amber-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-950">
                        {Math.round(analysis.confidence * 100)}% conf
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-ink-primary">
                    {errorMessage ||
                      "It's too noisy to hear clearly. Please move away from traffic and try again, or tap a hazard icon below."}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={resetToIdle}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-hazard-red px-4 py-3 text-sm font-bold text-white civic-transition hover:bg-red-700"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Try Voice Report Again</span>
            </button>

            <div className="rounded-xl border border-border-civic bg-surface p-3.5">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Or Tap a Hazard Icon Directly
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickHazard("FALLEN_WIRE")}
                  className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border border-border-civic bg-canvas px-2 py-2 text-xs font-bold text-ink-primary hover:border-hazard-red"
                >
                  <Zap className="h-4 w-4 text-hazard-red" />
                  <span>Fallen Wire</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickHazard("DAMAGED_POLE")}
                  className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border border-border-civic bg-canvas px-2 py-2 text-xs font-bold text-ink-primary hover:border-hazard-amber"
                >
                  <UtilityPole className="h-4 w-4 text-hazard-amber" />
                  <span>Damaged Pole</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickHazard("BROKEN_RAILWAY_TRACK")}
                  className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border border-border-civic bg-canvas px-2 py-2 text-xs font-bold text-ink-primary hover:border-dispatch-blue"
                >
                  <TrainFront className="h-4 w-4 text-dispatch-blue" />
                  <span>Broken Track</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VERIFYING READ-BACK CARD */}
        {step === "VERIFYING" && analysis && (
          <div className="space-y-4">
            <SafetyBanner
              severity={editableSeverity}
              safetyAdvice={analysis.safetyAdvice}
              department={activeRouting.department}
              authorityName={activeRouting.authorityName}
              helpline={activeRouting.helpline}
              emergencyHelpline={activeRouting.emergencyHelpline}
            />

            {/* Read-Back Confirmation Header */}
            <div className="rounded-xl border border-border-civic bg-surface p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-dispatch-blue">
                  Verify Before Dispatch
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full border border-border-civic bg-canvas px-2 py-0.5 text-[11px] font-semibold text-ink-primary">
                    {analysis.detectedLanguage}
                  </span>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-bold text-civic-teal">
                    {Math.round(analysis.confidence * 100)}%
                  </span>
                </div>
              </div>

              <p className="text-sm font-bold leading-snug text-ink-primary">
                &ldquo;I heard: {CATEGORY_LABELS[editableCategory]} near{" "}
                {editableLandmark || analysis.landmarkExtracted}. Is that
                right?&rdquo;
              </p>

              {/* Original Transcript */}
              <div className="rounded-lg border border-border-civic bg-canvas p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-ink-secondary">
                  Original Complaint ({analysis.detectedLanguage})
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-primary">
                  {analysis.transcriptOriginal}
                </p>
              </div>

              {/* User-Choice English Translation Toggle & Preview */}
              <div className="rounded-lg border border-border-civic bg-canvas p-3 space-y-2">
                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink-primary">
                    File formal English translation for authorities
                  </span>
                  <input
                    type="checkbox"
                    checked={translateToEnglish}
                    onChange={(e) => toggleTranslateDuringVerify(e.target.checked)}
                    className="h-4 w-4 accent-dispatch-blue cursor-pointer"
                  />
                </label>

                {translateToEnglish ? (
                  <textarea
                    rows={2}
                    value={editableEnglishText}
                    onChange={(e) => setEditableEnglishText(e.target.value)}
                    className="w-full rounded-lg border border-border-civic bg-surface px-2.5 py-2 text-xs leading-relaxed text-ink-primary"
                  />
                ) : (
                  <p className="text-xs font-medium text-ink-secondary">
                    Original Language Only — English translation omitted per your
                    choice.
                  </p>
                )}
              </div>

              {/* Editable Category & Severity */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-ink-secondary mb-1">
                    Hazard Type
                  </label>
                  <select
                    value={editableCategory}
                    onChange={(e) =>
                      setEditableCategory(e.target.value as IncidentCategory)
                    }
                    className="w-full min-h-[44px] rounded-lg border border-border-civic bg-surface px-2.5 text-xs font-semibold text-ink-primary"
                  >
                    {(Object.keys(CATEGORY_LABELS) as IncidentCategory[]).map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-ink-secondary mb-1">
                    Severity
                  </label>
                  <select
                    value={editableSeverity}
                    onChange={(e) =>
                      setEditableSeverity(e.target.value as Severity)
                    }
                    className="w-full min-h-[44px] rounded-lg border border-border-civic bg-surface px-2.5 text-xs font-semibold text-ink-primary"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                  </select>
                </div>
              </div>

              {/* Editable Landmark + City + Map Picker */}
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-bold text-ink-secondary mb-1">
                      Nearest Landmark
                    </label>
                    <input
                      type="text"
                      value={editableLandmark}
                      onChange={(e) => setEditableLandmark(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-border-civic bg-surface px-2.5 text-xs font-medium text-ink-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-ink-secondary mb-1">
                      City / Municipality
                    </label>
                    <input
                      type="text"
                      list="telltown-city-list"
                      value={gps.city}
                      onChange={(e) => {
                        const val = e.target.value;
                        const preset = CITY_PRESETS.find(
                          (c) => c.name.toLowerCase() === val.trim().toLowerCase()
                        );
                        if (preset) {
                          setGps({
                            lat: preset.lat,
                            lng: preset.lng,
                            city: preset.name,
                            gpsCaptured: false,
                          });
                        } else {
                          setGps((prev) => ({
                            ...prev,
                            city: val,
                          }));
                        }
                      }}
                      placeholder="City or Town"
                      className="w-full min-h-[44px] rounded-lg border border-border-civic bg-surface px-2.5 text-xs font-semibold text-ink-primary"
                    />
                    <datalist id="telltown-city-list">
                      {CITY_PRESETS.map((c) => (
                        <option key={c.name} value={c.name} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-ink-secondary">
                  <span className="font-mono truncate">{gpsStatus}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={requestGps}
                      className="inline-flex items-center gap-1 font-semibold text-dispatch-blue hover:underline"
                    >
                      <Navigation className="h-3 w-3" />
                      <span>GPS</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMapDrawer((prev) => !prev)}
                      className="font-semibold text-ink-primary underline"
                    >
                      {showMapDrawer ? "Hide map" : "Adjust pin"}
                    </button>
                  </div>
                </div>

                {showMapDrawer && (
                  <LocationPicker
                    lat={gps.lat}
                    lng={gps.lng}
                    interactive
                    onChange={(lat, lng) =>
                      setGps((prev) => ({
                        ...prev,
                        lat,
                        lng,
                        gpsCaptured: true,
                      }))
                    }
                  />
                )}
              </div>

              {/* Optional Hazard Photo Attachment */}
              <div className="space-y-2">
                {!photoPreviewUrl ? (
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border-civic bg-canvas px-3 py-2 text-xs font-semibold text-ink-secondary hover:border-ink-primary hover:text-ink-primary">
                    <Camera className="h-4 w-4" />
                    <span>Attach Optional Hazard Photo (JPEG/PNG/WebP)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <div className="relative overflow-hidden rounded-lg border border-border-civic">
                    <img
                      src={photoPreviewUrl}
                      alt="Hazard evidence preview"
                      className="h-36 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={clearPhoto}
                      aria-label="Remove attached photo"
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-ink-primary/85 text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {errorMessage && (
                <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-hazard-red">
                  {errorMessage}
                </p>
              )}

              {/* Routing Preview & Submit Actions */}
              <div className="rounded-lg border border-border-civic bg-canvas px-3 py-2 text-xs">
                <span className="text-ink-secondary">Routing to: </span>
                <strong className="text-ink-primary">
                  {activeRouting.authorityName}
                </strong>
                <span className="ml-1.5 font-mono text-dispatch-blue">
                  ({activeRouting.helpline})
                </span>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void submitVerifiedIncident(photoFile)}
                    className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-civic-teal px-4 py-3 text-sm font-bold text-white civic-transition hover:bg-teal-800 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    <span>Confirm & Submit</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={resetToIdle}
                    className="min-h-[48px] rounded-xl border border-border-civic bg-surface px-4 py-3 text-sm font-semibold text-ink-secondary hover:text-ink-primary"
                  >
                    Edit / Redo
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting || isVoiceConfirming}
                  onClick={() =>
                    listenForVoiceConfirmation(
                      () => void submitVerifiedIncident(photoFile),
                      () => resetToIdle()
                    )
                  }
                  className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-border-civic bg-canvas px-3 py-2 text-xs font-semibold text-ink-primary hover:border-dispatch-blue disabled:opacity-60"
                >
                  <Mic className="h-3.5 w-3.5 text-hazard-red" />
                  <span>
                    {isVoiceConfirming
                      ? 'Listening… say "Yes" to submit or "No" to redo'
                      : 'Or tap & say "Yes" to submit / "No" to redo'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SUBMITTED CONFIRMATION + TRACKING */}
        {step === "SUBMITTED" && submittedIncident && (
          <div className="space-y-4">
            <div className="rounded-xl border border-teal-300 bg-surface p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-civic-teal">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h1 className="mt-3 text-xl font-extrabold tracking-tight text-ink-primary">
                Hazard Reported & Routed
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Submitted to{" "}
                <strong className="text-ink-primary">
                  {submittedIncident.authorityName ??
                    DEPARTMENT_LABELS[submittedIncident.department]}
                </strong>{" "}
                as{" "}
                <strong className="text-hazard-red">
                  {submittedIncident.severity}
                </strong>
                .
              </p>

              <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-border-civic bg-canvas px-4 py-3">
                <div className="text-left">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-ink-secondary">
                    Tracking ID
                  </div>
                  <div className="font-mono text-2xl font-extrabold tracking-tight text-ink-primary">
                    {submittedIncident.trackingCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyTracking(submittedIncident.trackingCode)
                  }
                  className="ml-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-civic bg-surface px-3 py-1.5 text-xs font-bold text-ink-primary hover:bg-neutral-50"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-civic-teal" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Link
                  href={`/track/${submittedIncident.trackingCode}`}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center rounded-xl bg-dispatch-blue px-4 py-2.5 text-sm font-bold text-white civic-transition hover:bg-blue-800"
                >
                  Open Live Tracking Page
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    clearPhoto();
                    resetToIdle();
                  }}
                  className="min-h-[48px] rounded-xl border border-border-civic bg-surface px-4 py-2.5 text-sm font-semibold text-ink-primary hover:bg-neutral-50"
                >
                  Report Another
                </button>
              </div>
            </div>

            <TrackingTimeline
              currentStatus={submittedIncident.status}
              auditLog={submittedIncident.auditLog}
            />
          </div>
        )}
      </main>
    </div>
  );
}
