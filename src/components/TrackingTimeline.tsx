"use client";

import { Check, Clock } from "lucide-react";
import { AuditEntry, IncidentStatus } from "@/types/incident";

const ORDERED_STEPS: Array<{ status: IncidentStatus; label: string }> = [
  { status: "REPORTED", label: "Reported" },
  { status: "VERIFIED", label: "Verified" },
  { status: "DISPATCHED", label: "Dispatched" },
  { status: "RESOLVED", label: "Resolved" },
];

interface TrackingTimelineProps {
  currentStatus: IncidentStatus;
  auditLog: AuditEntry[];
}

export function TrackingTimeline({
  currentStatus,
  auditLog,
}: TrackingTimelineProps) {
  const activeIdx = ORDERED_STEPS.findIndex((s) => s.status === currentStatus);

  return (
    <div className="space-y-4">
      {/* 4-Step Progress Bar */}
      <div className="rounded-xl border border-border-civic bg-surface p-4">
        <div className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-secondary">
          Live Dispatch Progress
        </div>
        <div className="grid grid-cols-4 gap-2">
          {ORDERED_STEPS.map((step, index) => {
            const done = index <= activeIdx;
            const current = index === activeIdx;
            return (
              <div key={step.status} className="flex flex-col items-center text-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold civic-transition ${
                    current
                      ? step.status === "RESOLVED"
                        ? "border-civic-teal bg-civic-teal text-white"
                        : "border-dispatch-blue bg-dispatch-blue text-white"
                      : done
                        ? "border-civic-teal bg-teal-50 text-civic-teal"
                        : "border-border-civic bg-canvas text-ink-secondary"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : index + 1}
                </div>
                <span
                  className={`mt-1.5 text-[11px] font-semibold ${
                    done ? "text-ink-primary" : "text-ink-secondary"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Audit Trail */}
      <div className="rounded-xl border border-border-civic bg-surface p-4">
        <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
          <Clock className="h-3.5 w-3.5" />
          <span>Dispatch Audit Log</span>
        </div>
        <ol className="space-y-3">
          {[...auditLog].reverse().map((entry, idx) => (
            <li
              key={`${entry.timestamp}-${idx}`}
              className="relative border-l-2 border-border-civic pl-3.5 pb-1 last:pb-0"
            >
              <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-dispatch-blue" />
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-mono text-[11px] font-bold text-ink-primary">
                  {entry.status}
                </span>
                <span className="font-mono text-[11px] text-ink-secondary">
                  {new Date(entry.timestamp).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-primary">
                {entry.note}
              </p>
              <div className="mt-0.5 text-[11px] font-medium text-ink-secondary">
                {entry.actor}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
