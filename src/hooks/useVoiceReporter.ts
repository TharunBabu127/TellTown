"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CITY_PRESETS,
  Incident,
  IncidentCategory,
  Severity,
  VoiceAnalyzeResponse,
  getRoutingForCategory,
} from "@/types/incident";

export type ReporterStep =
  | "IDLE"
  | "LISTENING"
  | "ANALYZING"
  | "CLARIFYING"
  | "VERIFYING"
  | "SUBMITTED"
  | "ERROR_RECOVERY";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionResultList {
  length: number;
  [index: number]: BrowserSpeechRecognitionResult;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: BrowserSpeechRecognitionResultList;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useVoiceReporter() {
  const [step, setStep] = useState<ReporterStep>("IDLE");
  const [muted, setMuted] = useState(false);
  const [translateToEnglish, setTranslateToEnglish] = useState(true);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [noiseDb, setNoiseDb] = useState(-45);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [gps, setGps] = useState<{
    lat: number;
    lng: number;
    city: string;
    gpsCaptured: boolean;
  }>({
    lat: CITY_PRESETS[0].lat,
    lng: CITY_PRESETS[0].lng,
    city: CITY_PRESETS[0].name,
    gpsCaptured: false,
  });
  const [gpsStatus, setGpsStatus] = useState<string>(
    "Coimbatore (default until GPS granted)"
  );

  const [analysis, setAnalysis] = useState<VoiceAnalyzeResponse | null>(null);
  const [editableCategory, setEditableCategory] =
    useState<IncidentCategory>("FALLEN_WIRE");
  const [editableSeverity, setEditableSeverity] =
    useState<Severity>("CRITICAL");
  const [editableLandmark, setEditableLandmark] = useState("");
  const [editableEnglishText, setEditableEnglishText] = useState("");
  const [clarificationBaseTranscript, setClarificationBaseTranscript] =
    useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedIncident, setSubmittedIncident] = useState<Incident | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVoiceConfirming, setIsVoiceConfirming] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const noiseIntervalRef = useRef<number | null>(null);
  const finalTranscriptRef = useRef<string>("");
  const peakNoiseDbRef = useRef<number>(-45);
  const isClarifyingListenRef = useRef<boolean>(false);

  const speakText = useCallback(
    (text: string) => {
      if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "en-IN";
        utterance.rate = 1.02;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore TTS platform restrictions gracefully
      }
    },
    [muted]
  );

  const cleanupAudioCapture = useCallback(() => {
    if (noiseIntervalRef.current !== null) {
      window.clearInterval(noiseIntervalRef.current);
      noiseIntervalRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setAnalyserNode(null);
  }, []);

  useEffect(() => {
    return () => {
      cleanupAudioCapture();
    };
  }, [cleanupAudioCapture]);

  const requestGps = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGpsStatus("GPS unavailable — pick location on map");
      return;
    }
    setGpsStatus("Detecting GPS coordinates...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setGps((prev) => ({
          ...prev,
          lat,
          lng,
          gpsCaptured: true,
        }));
        setGpsStatus(`GPS Locked (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
      },
      () => {
        setGpsStatus("GPS permission skipped — adjust pin or city below");
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
    );
  }, []);

  const applyAnalysisResponse = useCallback(
    (data: VoiceAnalyzeResponse, baseTextForClarify: string) => {
      setAnalysis(data);
      setEditableCategory(data.category);
      setEditableSeverity(data.severity);
      setEditableLandmark(data.landmarkExtracted);
      setEditableEnglishText(data.transcriptEnglish ?? "");

      if (data.resolvedCity) {
        setGps((prev) => {
          const matchedPreset = CITY_PRESETS.find(
            (c) => c.name.toLowerCase() === data.resolvedCity.toLowerCase()
          );
          if (!prev.gpsCaptured && matchedPreset) {
            return {
              lat: matchedPreset.lat,
              lng: matchedPreset.lng,
              city: matchedPreset.name,
              gpsCaptured: false,
            };
          }
          return { ...prev, city: data.resolvedCity };
        });
      }

      if (data.isTooNoisy || data.confidence < 0.6) {
        setErrorMessage(
          "It's too noisy to hear clearly. Please move away from traffic and try again, or tap a hazard icon below."
        );
        setStep("ERROR_RECOVERY");
        speakText(
          "It's too noisy to hear clearly. Please move away from traffic and try again, or tap a hazard icon below."
        );
        return;
      }

      if (data.needsClarification && data.clarificationQuestion) {
        setClarificationBaseTranscript(baseTextForClarify || data.transcriptOriginal);
        setStep("CLARIFYING");
        speakText(data.clarificationQuestion);
        return;
      }

      setStep("VERIFYING");
      speakText(
        `${data.safetyAdvice} I heard: ${data.summary}. Is that right?`
      );
    },
    [speakText]
  );

  const runAnalysisRequest = useCallback(
    async (options: {
      transcript?: string;
      clarificationAnswer?: string;
      previousTranscript?: string;
      audioBlob?: Blob | null;
      fallbackCategory?: IncidentCategory;
      simulateNoise?: boolean;
      translateOverride?: boolean;
      landmarkHint?: string;
      cityHint?: string;
    }) => {
      setStep("ANALYZING");
      setErrorMessage(null);

      const useEnglish =
        options.translateOverride !== undefined
          ? options.translateOverride
          : translateToEnglish;

      try {
        let response: Response;

        if (options.audioBlob && options.audioBlob.size > 0) {
          const form = new FormData();
          const ext = options.audioBlob.type.includes("ogg")
            ? "ogg"
            : options.audioBlob.type.includes("mp4")
              ? "mp4"
              : "webm";
          form.append("audio", options.audioBlob, `recording.${ext}`);
          form.append("transcript", options.transcript ?? "");
          form.append("clarificationAnswer", options.clarificationAnswer ?? "");
          form.append("previousTranscript", options.previousTranscript ?? "");
          form.append("translateToEnglish", String(useEnglish));
          form.append("noiseLevelDb", String(Math.round(peakNoiseDbRef.current)));
          form.append("simulateNoise", String(Boolean(options.simulateNoise)));
          if (options.fallbackCategory) {
            form.append("fallbackCategory", options.fallbackCategory);
          }
          form.append("lat", String(gps.lat));
          form.append("lng", String(gps.lng));
          if (options.landmarkHint) form.append("landmarkHint", options.landmarkHint);
          if (options.cityHint ?? gps.city) {
            form.append("cityHint", options.cityHint ?? gps.city);
          }

          response = await fetch("/api/voice/analyze", {
            method: "POST",
            body: form,
          });
        } else {
          response = await fetch("/api/voice/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              transcript: options.transcript ?? "",
              clarificationAnswer: options.clarificationAnswer ?? "",
              previousTranscript: options.previousTranscript ?? "",
              translateToEnglish: useEnglish,
              noiseLevelDb: options.audioBlob
                ? Math.round(peakNoiseDbRef.current)
                : undefined,
              simulateNoise: Boolean(options.simulateNoise),
              fallbackCategory: options.fallbackCategory,
              lat: gps.lat,
              lng: gps.lng,
              landmarkHint: options.landmarkHint ?? "",
              cityHint: options.cityHint ?? gps.city,
            }),
          });
        }

        const data = (await response.json()) as VoiceAnalyzeResponse & {
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error || "Unable to analyze report.");
        }

        applyAnalysisResponse(
          data,
          options.previousTranscript || options.transcript || ""
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to analyze report.";
        setErrorMessage(msg);
        setStep("ERROR_RECOVERY");
      }
    },
    [applyAnalysisResponse, gps.city, gps.lat, gps.lng, translateToEnglish]
  );

  const startListening = useCallback(
    async (forClarification = false) => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setErrorMessage(
          "Microphone access is unavailable in this browser. Type your hazard or tap a quick hazard icon below."
        );
        setStep("ERROR_RECOVERY");
        return;
      }

      isClarifyingListenRef.current = forClarification;
      setErrorMessage(null);
      setLiveTranscript("");
      finalTranscriptRef.current = "";
      peakNoiseDbRef.current = -45;
      audioChunksRef.current = [];
      requestGps();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            noiseSuppression: true,
            echoCancellation: true,
            autoGainControl: true,
          },
        });
        mediaStreamRef.current = stream;

        // Real-time Web Audio Analyser for Canvas waveform + ambient dB meter
        const AudioCtx = window.AudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          source.connect(analyser);
          setAnalyserNode(analyser);

          const sampleData = new Uint8Array(analyser.fftSize);
          noiseIntervalRef.current = window.setInterval(() => {
            analyser.getByteTimeDomainData(sampleData);
            let sumSquares = 0;
            for (let i = 0; i < sampleData.length; i += 1) {
              const norm = (sampleData[i] - 128) / 128;
              sumSquares += norm * norm;
            }
            const rms = Math.sqrt(sumSquares / sampleData.length);
            const db = rms > 0.0001 ? 20 * Math.log10(rms) : -60;
            const clamped = Math.max(-60, Math.min(0, db));
            setNoiseDb(clamped);
            if (clamped > peakNoiseDbRef.current) {
              peakNoiseDbRef.current = clamped;
            }
          }, 120);
        }

        // MediaRecorder captures real playable audio clip for /admin
        const preferredMime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : MediaRecorder.isTypeSupported("audio/webm")
            ? "audio/webm"
            : "";
        const recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start(250);

        // Parallel browser SpeechRecognition for instant zero-key transcript
        const SpeechCtor = getSpeechRecognitionCtor();
        if (SpeechCtor) {
          const rec = new SpeechCtor();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = "en-IN";
          rec.onresult = (event) => {
            let interim = "";
            let finalized = "";
            for (let i = 0; i < event.results.length; i += 1) {
              const res = event.results[i];
              const chunk = res[0]?.transcript ?? "";
              if (res.isFinal) {
                finalized += `${chunk} `;
              } else {
                interim += chunk;
              }
            }
            finalTranscriptRef.current = finalized.trim();
            setLiveTranscript(`${finalized}${interim}`.trim());
          };
          rec.onerror = () => {
            // Keep MediaRecorder running even if SpeechRecognition errors
          };
          recognitionRef.current = rec;
          try {
            rec.start();
          } catch {
            // Ignore speech recognition start issues
          }
        }

        setStep("LISTENING");
        if (!forClarification) {
          speakText(
            "TellTown is listening. Tell me what hazard you see and where you are."
          );
        }
      } catch {
        cleanupAudioCapture();
        setErrorMessage(
          "Microphone permission was denied or no mic was detected. You can still type your report or tap a quick hazard icon below."
        );
        setStep("ERROR_RECOVERY");
      }
    },
    [cleanupAudioCapture, requestGps, speakText]
  );

  const stopListeningAndAnalyze = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    const capturedText = (liveTranscript || finalTranscriptRef.current).trim();

    if (!recorder || recorder.state === "inactive") {
      cleanupAudioCapture();
      if (isClarifyingListenRef.current) {
        void runAnalysisRequest({
          previousTranscript: clarificationBaseTranscript,
          clarificationAnswer: capturedText || "Near main junction, wire sparking",
        });
      } else {
        void runAnalysisRequest({ transcript: capturedText });
      }
      return;
    }

    recorder.onstop = () => {
      const mimeType = recorder.mimeType || "audio/webm";
      const blob = new Blob(audioChunksRef.current, { type: mimeType });
      cleanupAudioCapture();

      if (isClarifyingListenRef.current) {
        void runAnalysisRequest({
          previousTranscript: clarificationBaseTranscript,
          clarificationAnswer:
            capturedText || "Yes wire is sparking near main road junction",
          audioBlob: blob,
        });
      } else {
        void runAnalysisRequest({
          transcript: capturedText,
          audioBlob: blob,
        });
      }
    };

    try {
      recorder.stop();
    } catch {
      cleanupAudioCapture();
      setStep("ERROR_RECOVERY");
      setErrorMessage("Could not finalize audio recording. Please try again.");
    }
  }, [
    clarificationBaseTranscript,
    cleanupAudioCapture,
    liveTranscript,
    runAnalysisRequest,
  ]);

  const toggleTranslateDuringVerify = useCallback(
    (nextTranslate: boolean) => {
      setTranslateToEnglish(nextTranslate);
      if (!analysis) return;

      if (!nextTranslate) {
        setAnalysis({
          ...analysis,
          translatedToEnglish: false,
          transcriptEnglish: null,
        });
        setEditableEnglishText("");
      } else {
        void runAnalysisRequest({
          transcript: analysis.transcriptOriginal,
          translateOverride: true,
          landmarkHint: editableLandmark,
          cityHint: gps.city,
        });
      }
    },
    [analysis, editableLandmark, gps.city, runAnalysisRequest]
  );

  const submitVerifiedIncident = useCallback(
    async (photoFile: File | null) => {
      if (!analysis) return;
      setIsSubmitting(true);
      setErrorMessage(null);

      try {
        const cleanLandmark =
          editableLandmark.trim() || analysis.landmarkExtracted;
        const routing = getRoutingForCategory(
          editableCategory,
          editableSeverity,
          gps.city,
          gps.lat,
          gps.lng
        );
        const payload = {
          category: editableCategory,
          severity: editableSeverity,
          location: {
            lat: gps.lat,
            lng: gps.lng,
            landmark: cleanLandmark,
            city: gps.city,
            gpsCaptured: gps.gpsCaptured,
          },
          transcriptOriginal: analysis.transcriptOriginal,
          transcriptEnglish: translateToEnglish
            ? editableEnglishText.trim() ||
              analysis.transcriptEnglish ||
              analysis.transcriptOriginal
            : null,
          translatedToEnglish: translateToEnglish,
          detectedLanguage: analysis.detectedLanguage,
          summary: `${editableSeverity === "CRITICAL" ? "Critical: " : ""}${analysis.summary.split(" near ")[0]} near ${cleanLandmark}`,
          safetyAdvice: analysis.safetyAdvice,
          confidence: analysis.confidence,
          analysisMode: analysis.mode,
          audioFilename: analysis.audioFilename,
        };

        let response: Response;
        if (photoFile) {
          const form = new FormData();
          form.append("payload", JSON.stringify(payload));
          form.append("photo", photoFile);
          response = await fetch("/api/incidents", {
            method: "POST",
            body: form,
          });
        } else {
          response = await fetch("/api/incidents", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
        }

        const data = (await response.json()) as {
          incident?: Incident;
          error?: string;
        };
        if (!response.ok || !data.incident) {
          throw new Error(data.error || "Failed to submit incident.");
        }

        setSubmittedIncident(data.incident);
        setStep("SUBMITTED");
        speakText(
          `Submitted to ${routing.authorityName} as ${editableSeverity}. Your tracking ID is ${data.incident.trackingCode}.`
        );
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Could not submit incident."
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      analysis,
      editableCategory,
      editableEnglishText,
      editableLandmark,
      editableSeverity,
      gps,
      speakText,
      translateToEnglish,
    ]
  );

  const resetToIdle = useCallback(() => {
    cleanupAudioCapture();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStep("IDLE");
    setAnalysis(null);
    setSubmittedIncident(null);
    setErrorMessage(null);
    setLiveTranscript("");
    setClarificationBaseTranscript("");
    setIsVoiceConfirming(false);
  }, [cleanupAudioCapture]);

  const listenForVoiceConfirmation = useCallback(
    (onConfirm: () => void, onReject: () => void) => {
      const SpeechCtor = getSpeechRecognitionCtor();
      if (!SpeechCtor) {
        setErrorMessage(
          "Voice confirmation requires browser speech support—use the Confirm & Submit button below."
        );
        return;
      }
      setIsVoiceConfirming(true);
      const rec = new SpeechCtor();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-IN";
      rec.onresult = (event) => {
        const spoken = (event.results[0]?.[0]?.transcript ?? "").toLowerCase();
        setIsVoiceConfirming(false);
        if (/\b(yes|yeah|yep|confirm|submit|ok|okay|correct|right|aama|haan)\b/.test(spoken)) {
          onConfirm();
        } else if (/\b(no|nope|edit|change|cancel|wrong|illa|nahi)\b/.test(spoken)) {
          onReject();
        }
      };
      rec.onerror = () => setIsVoiceConfirming(false);
      rec.onend = () => setIsVoiceConfirming(false);
      try {
        rec.start();
      } catch {
        setIsVoiceConfirming(false);
      }
    },
    []
  );

  return {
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
  };
}
