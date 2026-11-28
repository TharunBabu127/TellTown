"use client";

import Link from "next/link";
import { useState } from "react";
import { Info, Search, ShieldCheck, Volume2, VolumeX } from "lucide-react";
import { AnalysisMode } from "@/types/incident";

interface TopNavProps {
  mode: AnalysisMode;
  activeRoute: "citizen" | "track" | "admin";
  muted?: boolean;
  onToggleMute?: () => void;
  maxWidthClass?: string;
}

export function TopNav({
  mode,
  activeRoute,
  muted,
  onToggleMute,
  maxWidthClass = "max-w-md",
}: TopNavProps) {
  const [showModeTip, setShowModeTip] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-border-civic bg-canvas/95 backdrop-blur-sm">
      <div
        className={`mx-auto flex ${maxWidthClass} items-center justify-between gap-2 px-4 py-2.5`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md py-1 pr-1 civic-transition hover:opacity-85"
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-hazard-red text-white"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3v18" />
                <path d="M7 8v8" />
                <path d="M17 8v8" />
                <path d="M3 11v2" />
                <path d="M21 11v2" />
              </svg>
            </span>
            <span className="text-base font-extrabold tracking-tight text-ink-primary">
              TellTown
            </span>
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowModeTip((prev) => !prev)}
              onMouseEnter={() => setShowModeTip(true)}
              onMouseLeave={() => setShowModeTip(false)}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold civic-transition ${
                mode === "live-groq"
                  ? "border-teal-200 bg-teal-50 text-civic-teal"
                  : "border-border-civic bg-surface text-ink-secondary hover:border-neutral-400"
              }`}
              title={
                mode === "live-groq"
                  ? "Connected to Groq Whisper Large v3 Turbo & Llama 3.3 70B"
                  : "Add GROQ_API_KEY in environment to unlock live Whisper + Llama 3.3"
              }
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  mode === "live-groq" ? "bg-civic-teal" : "bg-hazard-amber"
                }`}
              />
              <span className="truncate max-w-[165px] sm:max-w-none">
                {mode === "live-groq"
                  ? "Live Groq AI Mode"
                  : "API Key Not Set — Running in Smart Local Demo Mode"}
              </span>
              <Info className="h-3 w-3 shrink-0 opacity-70" />
            </button>

            {showModeTip && (
              <div
                role="tooltip"
                className="absolute left-0 top-full z-40 mt-1.5 w-72 rounded-lg border border-border-civic bg-surface p-3 text-xs leading-relaxed text-ink-secondary shadow-md"
              >
                {mode === "live-groq" ? (
                  <p>
                    <strong className="text-ink-primary">Live Groq AI Active:</strong>{" "}
                    Audio uses Whisper Large v3 Turbo and triage runs on Llama 3.3
                    70B Versatile.
                  </p>
                ) : (
                  <p>
                    <strong className="text-ink-primary">Smart Local Demo Mode:</strong>{" "}
                    Runs end-to-end with zero API keys using browser speech capture +
                    TellTown&apos;s multilingual Tanglish/Hinglish/Indic NLP engine. Set{" "}
                    <code className="font-mono text-[11px] text-ink-primary">
                      GROQ_API_KEY
                    </code>{" "}
                    to enable live Whisper + Llama 3.3.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <nav className="flex items-center gap-1.5 shrink-0">
          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute voice feedback" : "Mute voice feedback"}
              title={muted ? "Unmute voice feedback" : "Mute voice feedback"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-civic bg-surface text-ink-secondary civic-transition hover:text-ink-primary"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4 text-dispatch-blue" />
              )}
            </button>
          )}

          {activeRoute !== "track" && (
            <Link
              href="/track"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-civic bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-primary civic-transition hover:bg-neutral-50"
            >
              <Search className="h-3.5 w-3.5 text-ink-secondary" />
              <span>Track</span>
            </Link>
          )}

          {activeRoute !== "admin" ? (
            <Link
              href="/admin"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-ink-secondary civic-transition hover:bg-surface hover:text-ink-primary"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          ) : (
            <Link
              href="/"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-civic bg-surface px-3 py-1.5 text-xs font-semibold text-ink-primary civic-transition hover:bg-neutral-50"
            >
              <span>Citizen App</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
