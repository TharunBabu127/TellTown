"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl border border-border-civic bg-surface p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-hazard-amber border border-amber-200">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold tracking-tight text-ink-primary">
          Something interrupted TellTown
        </h2>
        <p className="mt-1.5 text-sm text-ink-secondary">
          For urgent danger, call National Emergency{" "}
          <a
            href="tel:112"
            className="font-mono font-bold text-hazard-red underline"
          >
            112
          </a>{" "}
          directly, or retry loading this screen.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-ink-primary px-5 py-2.5 text-sm font-semibold text-white civic-transition hover:bg-neutral-800"
        >
          <RefreshCw className="h-4 w-4" />
          Reload Screen
        </button>
      </div>
    </div>
  );
}
