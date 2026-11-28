"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, MapPin, RefreshCw } from "lucide-react";
import { LocationPicker } from "@/components/LocationPicker";
import { SafetyBanner } from "@/components/SafetyBanner";
import { TopNav } from "@/components/TopNav";
import { TrackingTimeline } from "@/components/TrackingTimeline";
import {
  CATEGORY_LABELS,
  DEPARTMENT_LABELS,
  Incident,
} from "@/types/incident";

export default function TrackCodePage() {
  const params = useParams<{ code: string }>();
  const rawCode = params?.code ?? "";
  const normalizedCode = rawCode.toUpperCase();

  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadIncident = useCallback(async () => {
    if (!normalizedCode) return;
    try {
      const res = await fetch(
        `/api/incidents/track/${encodeURIComponent(normalizedCode)}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as { incident?: Incident; error?: string };
      if (!res.ok || !data.incident) {
        setError(data.error || "Incident not found.");
        setIncident(null);
      } else {
        setIncident(data.incident);
        setError(null);
      }
    } catch {
      setError("Could not refresh tracking status.");
    } finally {
      setLoading(false);
    }
  }, [normalizedCode]);

  useEffect(() => {
    void loadIncident();
    const timer = window.setInterval(() => {
      void loadIncident();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [loadIncident]);

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <TopNav
        mode={incident?.analysisMode ?? "local-demo"}
        activeRoute="track"
        maxWidthClass="max-w-lg"
      />
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-5 space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-secondary hover:text-ink-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Report</span>
          </Link>
          <button
            type="button"
            onClick={() => void loadIncident()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-civic bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-primary hover:bg-neutral-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-border-civic bg-surface p-8 text-center text-sm text-ink-secondary">
            Loading tracking record <span className="font-mono">{normalizedCode}</span>…
          </div>
        ) : error || !incident ? (
          <div className="rounded-xl border border-red-300 bg-red-50 p-6 text-center space-y-3">
            <div className="font-mono text-lg font-bold text-hazard-red">
              {normalizedCode}
            </div>
            <p className="text-sm font-medium text-ink-primary">
              {error || "Tracking code not found."}
            </p>
            <Link
              href="/track"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-ink-primary px-4 py-2 text-xs font-bold text-white"
            >
              Search Another ID
            </Link>
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-border-civic bg-surface p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-ink-secondary">
                    Tracking ID
                  </div>
                  <h1 className="font-mono text-2xl font-extrabold text-ink-primary">
                    {incident.trackingCode}
                  </h1>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${
                      incident.status === "RESOLVED"
                        ? "bg-teal-50 text-civic-teal border border-teal-200"
                        : incident.status === "DISPATCHED"
                          ? "bg-blue-50 text-dispatch-blue border border-blue-200"
                          : "bg-amber-50 text-hazard-amber border border-amber-200"
                    }`}
                  >
                    {incident.status}
                  </span>
                </div>
              </div>

              <div className="border-t border-border-civic pt-3 space-y-1.5">
                <div className="text-sm font-bold text-ink-primary">
                  {CATEGORY_LABELS[incident.category]}
                </div>
                <div className="flex items-start gap-1.5 text-xs text-ink-secondary">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-hazard-red" />
                  <span>
                    {incident.location.landmark}, {incident.location.city}
                  </span>
                </div>
                <div className="text-xs text-ink-secondary">
                  Assigned:{" "}
                  <strong className="text-ink-primary">
                    {incident.authorityName ??
                      DEPARTMENT_LABELS[incident.department]}
                  </strong>
                </div>
              </div>

              <LocationPicker
                lat={incident.location.lat}
                lng={incident.location.lng}
                interactive={false}
                heightClass="h-44"
              />
            </div>

            <TrackingTimeline
              currentStatus={incident.status}
              auditLog={incident.auditLog}
            />

            <SafetyBanner
              severity={incident.severity}
              safetyAdvice={incident.safetyAdvice}
              department={incident.department}
              authorityName={incident.authorityName}
              helpline={incident.helpline}
              emergencyHelpline={incident.emergencyHelpline}
            />
          </>
        )}
      </main>
    </div>
  );
}
