"use client";

import { AlertOctagon, Phone, ShieldAlert } from "lucide-react";
import { Department, DEPARTMENT_LABELS, Severity } from "@/types/incident";

interface SafetyBannerProps {
  severity: Severity;
  safetyAdvice: string;
  department: Department;
  authorityName?: string;
  helpline: string;
  emergencyHelpline: string | null;
}

export function SafetyBanner({
  severity,
  safetyAdvice,
  department,
  authorityName,
  helpline,
  emergencyHelpline,
}: SafetyBannerProps) {
  const isCritical = severity === "CRITICAL";

  return (
    <div className="space-y-2.5">
      <div
        role="alert"
        className={`rounded-xl border p-4 ${
          isCritical
            ? "border-red-300 bg-red-50 text-ink-primary"
            : severity === "HIGH"
              ? "border-amber-300 bg-amber-50 text-ink-primary"
              : "border-teal-300 bg-teal-50 text-ink-primary"
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              isCritical
                ? "bg-hazard-red text-white"
                : severity === "HIGH"
                  ? "bg-hazard-amber text-white"
                  : "bg-civic-teal text-white"
            }`}
          >
            {isCritical ? (
              <AlertOctagon className="h-4 w-4" />
            ) : (
              <ShieldAlert className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider">
                Immediate Safety Action
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  isCritical
                    ? "bg-hazard-red text-white"
                    : severity === "HIGH"
                      ? "bg-hazard-amber text-white"
                      : "bg-civic-teal text-white"
                }`}
              >
                {severity}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium leading-relaxed text-ink-primary">
              {safetyAdvice}
            </p>
          </div>
        </div>
      </div>

      {/* One-Tap Emergency Escalation Cards */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <a
          href={`tel:${helpline}`}
          className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-border-civic bg-surface px-3.5 py-2.5 civic-transition hover:border-dispatch-blue"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-ink-secondary truncate">
              {authorityName || DEPARTMENT_LABELS[department]}
            </div>
            <div className="font-mono text-sm font-bold text-dispatch-blue">
              Call {helpline}
            </div>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-dispatch-blue">
            <Phone className="h-4 w-4" />
          </span>
        </a>

        {emergencyHelpline && (
          <a
            href={`tel:${emergencyHelpline}`}
            className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-red-300 bg-hazard-red px-3.5 py-2.5 text-white civic-transition hover:bg-red-700"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-red-100">
                National Emergency
              </div>
              <div className="font-mono text-sm font-extrabold">
                Call {emergencyHelpline} Now
              </div>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
              <Phone className="h-4 w-4" />
            </span>
          </a>
        )}
      </div>
    </div>
  );
}
