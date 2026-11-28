"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertOctagon,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileAudio,
  Filter,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Truck,
} from "lucide-react";
import {
  AnalysisMode,
  CATEGORY_LABELS,
  DEPARTMENT_LABELS,
  Department,
  Incident,
  IncidentStatus,
  Severity,
} from "@/types/incident";
import { LocationPicker } from "./LocationPicker";
import { TopNav } from "./TopNav";
import { TrackingTimeline } from "./TrackingTimeline";

interface Stats {
  total: number;
  active: number;
  criticalOpen: number;
  dispatched: number;
  resolved: number;
}

interface AdminDashboardProps {
  initialIncidents: Incident[];
  initialStats: Stats;
  initialMode: AnalysisMode;
}

export function AdminDashboard({
  initialIncidents,
  initialStats,
  initialMode,
}: AdminDashboardProps) {
  const [incidents, setIncidents] = useState<Incident[]>(initialIncidents);
  const [stats, setStats] = useState<Stats>(initialStats);
  const [mode, setMode] = useState<AnalysisMode>(initialMode);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialIncidents[0]?.id ?? null
  );

  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [nextStatus, setNextStatus] = useState<IncidentStatus>("VERIFIED");
  const [dispatchNote, setDispatchNote] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateFeedback, setUpdateFeedback] = useState<string | null>(null);

  const selectedIncident = useMemo(
    () => incidents.find((i) => i.id === selectedId) ?? incidents[0] ?? null,
    [incidents, selectedId]
  );

  useEffect(() => {
    if (selectedIncident) {
      setNextStatus(selectedIncident.status);
      setDispatchNote("");
      setUpdateFeedback(null);
    }
  }, [selectedIncident]);

  const fetchFiltered = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const params = new URLSearchParams();
      if (departmentFilter !== "ALL") params.set("department", departmentFilter);
      if (severityFilter !== "ALL") params.set("severity", severityFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());

      const res = await fetch(`/api/incidents?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;

      const data = (await res.json()) as {
        incidents: Incident[];
        stats: Stats;
        mode: AnalysisMode;
      };
      setIncidents(data.incidents);
      setStats(data.stats);
      setMode(data.mode);
      if (
        data.incidents.length > 0 &&
        !data.incidents.some((i) => i.id === selectedId)
      ) {
        setSelectedId(data.incidents[0].id);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [departmentFilter, searchQuery, selectedId, severityFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchFiltered();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchFiltered]);

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident) return;
    setIsUpdating(true);
    setUpdateFeedback(null);

    try {
      const res = await fetch(`/api/incidents/${selectedIncident.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          note: dispatchNote.trim() || undefined,
          actor: "Control Room Dispatcher",
        }),
      });
      const data = (await res.json()) as { incident?: Incident; error?: string };
      if (!res.ok || !data.incident) {
        setUpdateFeedback(data.error || "Update failed.");
        return;
      }

      setDispatchNote("");
      setUpdateFeedback(`Updated ${data.incident.trackingCode} to ${data.incident.status}.`);
      await fetchFiltered();
    } catch {
      setUpdateFeedback("Network error while updating status.");
    } finally {
      setIsUpdating(false);
    }
  };

  const severityBadgeClass = (sev: Severity) => {
    switch (sev) {
      case "CRITICAL":
        return "bg-hazard-red text-white";
      case "HIGH":
        return "bg-hazard-amber text-white";
      case "MEDIUM":
        return "bg-neutral-700 text-white";
    }
  };

  const statusBadgeClass = (status: IncidentStatus) => {
    switch (status) {
      case "REPORTED":
        return "border-red-200 bg-red-50 text-hazard-red";
      case "VERIFIED":
        return "border-amber-200 bg-amber-50 text-hazard-amber";
      case "DISPATCHED":
        return "border-blue-200 bg-blue-50 text-dispatch-blue";
      case "RESOLVED":
        return "border-teal-200 bg-teal-50 text-civic-teal";
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <TopNav mode={mode} activeRoute="admin" maxWidthClass="max-w-7xl" />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 space-y-5">
        {/* Page Header + KPI Summary Strip */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
              Authority Operations Console
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
              Public Safety Dispatch Triage
            </h1>
          </div>
          <button
            type="button"
            onClick={() => void fetchFiltered()}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-border-civic bg-surface px-3.5 py-2 text-xs font-bold text-ink-primary civic-transition hover:bg-neutral-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh Feed</span>
          </button>
        </div>

        <section
          aria-label="Dispatch KPIs"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <div className="rounded-xl border border-border-civic bg-surface p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary">
              <span>Active Reports</span>
              <Activity className="h-4 w-4 text-ink-secondary" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-ink-primary">
              {stats.active}
            </div>
          </div>

          <div className="rounded-xl border border-red-200 bg-surface p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-hazard-red">
              <span>Critical Open</span>
              <AlertOctagon className="h-4 w-4 text-hazard-red" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-hazard-red">
              {stats.criticalOpen}
            </div>
          </div>

          <div className="rounded-xl border border-border-civic bg-surface p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-dispatch-blue">
              <span>Crews Dispatched</span>
              <Truck className="h-4 w-4 text-dispatch-blue" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-dispatch-blue">
              {stats.dispatched}
            </div>
          </div>

          <div className="rounded-xl border border-border-civic bg-surface p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-civic-teal">
              <span>Resolved</span>
              <CheckCircle2 className="h-4 w-4 text-civic-teal" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-civic-teal">
              {stats.resolved}
            </div>
          </div>
        </section>

        {/* Filter Toolbar */}
        <section
          aria-label="Filter incidents"
          className="rounded-xl border border-border-civic bg-surface p-3.5"
        >
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by TT-code, landmark, city, or keyword…"
                className="w-full min-h-[42px] rounded-lg border border-border-civic bg-canvas pl-9 pr-3 text-xs font-medium text-ink-primary"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by Department"
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-border-civic bg-canvas px-2.5 text-xs font-semibold text-ink-primary"
              >
                <option value="ALL">All Departments</option>
                {(Object.keys(DEPARTMENT_LABELS) as Department[]).map((dept) => (
                  <option key={dept} value={dept}>
                    {DEPARTMENT_LABELS[dept]}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter by Severity"
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-border-civic bg-canvas px-2.5 text-xs font-semibold text-ink-primary"
              >
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter by Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-border-civic bg-canvas px-2.5 text-xs font-semibold text-ink-primary"
              >
                <option value="ALL">All Statuses</option>
                <option value="REPORTED">REPORTED</option>
                <option value="VERIFIED">VERIFIED</option>
                <option value="DISPATCHED">DISPATCHED</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            </div>
          </div>
        </section>

        {/* Split Incident Queue + Detail Inspector */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* Incident List Table */}
          <section
            aria-label="Incident Queue"
            className="lg:col-span-7 rounded-xl border border-border-civic bg-surface overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-border-civic px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                <Filter className="h-3.5 w-3.5" />
                <span>Incoming Reports ({incidents.length})</span>
              </div>
              <span className="text-[11px] font-medium text-ink-secondary">
                Click row to inspect & dispatch
              </span>
            </div>

            {incidents.length === 0 ? (
              <div className="p-8 text-center text-sm text-ink-secondary">
                No incidents match the active filters.
              </div>
            ) : (
              <div className="divide-y divide-border-civic">
                {incidents.map((item) => {
                  const isSelected = selectedIncident?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full text-left px-4 py-3.5 civic-transition ${
                        isSelected
                          ? "bg-blue-50/60 border-l-4 border-l-dispatch-blue"
                          : "hover:bg-canvas/70 border-l-4 border-l-transparent"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-extrabold text-ink-primary">
                            {item.trackingCode}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${severityBadgeClass(
                              item.severity
                            )}`}
                          >
                            {item.severity}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusBadgeClass(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-ink-secondary">
                          {new Date(item.createdAt).toLocaleString("en-IN", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="mt-1.5 text-sm font-bold text-ink-primary">
                        {CATEGORY_LABELS[item.category]} —{" "}
                        <span className="font-semibold text-ink-secondary">
                          {item.location.landmark}, {item.location.city}
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-1 text-xs text-ink-secondary">
                        {item.translatedToEnglish && item.transcriptEnglish
                          ? item.transcriptEnglish
                          : item.transcriptOriginal}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="rounded bg-canvas border border-border-civic px-2 py-0.5 font-semibold text-ink-primary">
                          {item.authorityName ?? DEPARTMENT_LABELS[item.department]}
                        </span>
                        <span className="rounded bg-canvas border border-border-civic px-2 py-0.5 font-medium text-ink-secondary">
                          {item.detectedLanguage}
                        </span>
                        {!item.translatedToEnglish && (
                          <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-900">
                            Original Language Only
                          </span>
                        )}
                        {item.audioFilename && (
                          <span className="inline-flex items-center gap-1 text-dispatch-blue font-semibold">
                            <FileAudio className="h-3 w-3" />
                            Audio
                          </span>
                        )}
                        {item.photoFilename && (
                          <span className="inline-flex items-center gap-1 text-civic-teal font-semibold">
                            <Camera className="h-3 w-3" />
                            Photo
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Detail Inspector Panel */}
          <section
            aria-label="Incident Detail Inspector"
            className="lg:col-span-5 space-y-4"
          >
            {!selectedIncident ? (
              <div className="rounded-xl border border-border-civic bg-surface p-6 text-center text-sm text-ink-secondary">
                Select an incident from the queue to inspect GPS pin, audio, and
                dispatch controls.
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-border-civic bg-surface p-4 space-y-4">
                  {/* Inspector Header */}
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-civic pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xl font-extrabold text-ink-primary">
                          {selectedIncident.trackingCode}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${severityBadgeClass(
                            selectedIncident.severity
                          )}`}
                        >
                          {selectedIncident.severity}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-bold text-ink-primary">
                        {CATEGORY_LABELS[selectedIncident.category]}
                      </div>
                    </div>

                    <Link
                      href={`/track/${selectedIncident.trackingCode}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-border-civic bg-canvas px-2.5 py-1.5 text-xs font-bold text-dispatch-blue hover:border-dispatch-blue"
                    >
                      <span>Citizen View</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  {/* Routing & GPS Coordinates */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-hazard-red" />
                      <div>
                        <div className="font-bold text-ink-primary">
                          {selectedIncident.location.landmark},{" "}
                          {selectedIncident.location.city}
                        </div>
                        <div className="font-mono text-[11px] text-ink-secondary">
                          {selectedIncident.location.lat.toFixed(5)},{" "}
                          {selectedIncident.location.lng.toFixed(5)}{" "}
                          {selectedIncident.location.gpsCaptured
                            ? "(GPS)"
                            : "(Preset/Pin)"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-border-civic bg-canvas px-3 py-2">
                      <div>
                        <span className="text-ink-secondary">Authority: </span>
                        <strong className="text-ink-primary">
                          {selectedIncident.authorityName ??
                            DEPARTMENT_LABELS[selectedIncident.department]}
                        </strong>
                      </div>
                      <a
                        href={`tel:${selectedIncident.helpline}`}
                        className="inline-flex items-center gap-1 font-mono font-bold text-dispatch-blue hover:underline"
                      >
                        <Phone className="h-3 w-3" />
                        {selectedIncident.helpline}
                      </a>
                    </div>
                  </div>

                  {/* Leaflet Map */}
                  <LocationPicker
                    lat={selectedIncident.location.lat}
                    lng={selectedIncident.location.lng}
                    interactive={false}
                    heightClass="h-44"
                  />

                  {/* Audio Replay Bar */}
                  <div className="rounded-lg border border-border-civic bg-canvas p-3">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                      <FileAudio className="h-3.5 w-3.5" />
                      <span>Citizen Voice Recording</span>
                    </div>
                    {selectedIncident.audioFilename ? (
                      <audio
                        controls
                        className="w-full h-9"
                        src={`/api/uploads/${selectedIncident.audioFilename}`}
                      />
                    ) : (
                      <p className="text-xs text-ink-secondary">
                        Text / Demo submission (no audio file attached).
                      </p>
                    )}
                  </div>

                  {/* Photo Attachment */}
                  {selectedIncident.photoFilename && (
                    <div className="overflow-hidden rounded-lg border border-border-civic">
                      <div className="border-b border-border-civic bg-canvas px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                        Attached Hazard Photo
                      </div>
                      <img
                        src={`/api/uploads/${selectedIncident.photoFilename}`}
                        alt={`Hazard photo for ${selectedIncident.trackingCode}`}
                        className="max-h-52 w-full object-cover"
                      />
                    </div>
                  )}

                  {/* Original vs English Side-by-Side / Dual Comparison */}
                  <div className="grid grid-cols-1 gap-2.5">
                    <div className="rounded-lg border border-border-civic bg-canvas p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-secondary">
                          Original Transcript
                        </span>
                        <span className="rounded bg-surface border border-border-civic px-1.5 py-0.5 text-[10px] font-bold text-ink-primary">
                          {selectedIncident.detectedLanguage}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-primary">
                        {selectedIncident.transcriptOriginal}
                      </p>
                    </div>

                    <div className="rounded-lg border border-border-civic bg-canvas p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-secondary">
                          English Dispatch Filing
                        </span>
                        {!selectedIncident.translatedToEnglish && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            Submitted in Original Language Only
                          </span>
                        )}
                      </div>
                      {selectedIncident.translatedToEnglish &&
                      selectedIncident.transcriptEnglish ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-primary">
                          {selectedIncident.transcriptEnglish}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs italic text-ink-secondary">
                          Citizen opted out of English translation. Review original
                          transcript or play voice clip above.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Status Workflow Updater */}
                  <form
                    onSubmit={handleStatusUpdate}
                    className="rounded-xl border border-border-civic bg-canvas p-3.5 space-y-2.5"
                  >
                    <div className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                      Update Dispatch Status
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <select
                        aria-label="New Incident Status"
                        value={nextStatus}
                        onChange={(e) =>
                          setNextStatus(e.target.value as IncidentStatus)
                        }
                        className="w-full min-h-[44px] rounded-lg border border-border-civic bg-surface px-2.5 text-xs font-bold text-ink-primary"
                      >
                        <option value="REPORTED">REPORTED</option>
                        <option value="VERIFIED">VERIFIED</option>
                        <option value="DISPATCHED">DISPATCHED</option>
                        <option value="RESOLVED">RESOLVED</option>
                      </select>

                      <button
                        type="submit"
                        disabled={isUpdating}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-dispatch-blue px-4 py-2 text-xs font-bold text-white civic-transition hover:bg-blue-800 disabled:opacity-50"
                      >
                        {isUpdating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>Save Status</span>
                      </button>
                    </div>

                    <input
                      type="text"
                      value={dispatchNote}
                      onChange={(e) => setDispatchNote(e.target.value)}
                      placeholder="Optional dispatcher note (e.g., Feeder crew van #4 dispatched)…"
                      className="w-full min-h-[40px] rounded-lg border border-border-civic bg-surface px-3 text-xs text-ink-primary"
                    />

                    {updateFeedback && (
                      <p className="text-xs font-semibold text-civic-teal">
                        {updateFeedback}
                      </p>
                    )}
                  </form>
                </div>

                <TrackingTimeline
                  currentStatus={selectedIncident.status}
                  auditLog={selectedIncident.auditLog}
                />
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
