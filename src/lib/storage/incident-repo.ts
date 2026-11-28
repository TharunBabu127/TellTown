import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { z } from "zod";
import {
  CreateIncidentInput,
  Department,
  Incident,
  IncidentSchema,
  IncidentStatus,
  Severity,
  UpdateIncidentInput,
  getRoutingForCategory,
} from "@/types/incident";
import { ensureStorageDirs, getIncidentsFilePath } from "./paths";
import { SEED_INCIDENTS } from "./seed-data";

const IncidentListSchema = z.array(IncidentSchema);

// In-process async mutex to serialize reads/writes and avoid lost updates.
let mutexQueue: Promise<void> = Promise.resolve();

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const run = mutexQueue.then(task, task);
  mutexQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function writeAtomicJson(filePath: string, data: Incident[]): Promise<void> {
  const dir = path.dirname(filePath);
  const tempPath = path.join(dir, `incidents.${crypto.randomUUID()}.tmp`);
  const payload = JSON.stringify(data, null, 2);

  await fs.writeFile(tempPath, payload, { encoding: "utf8", mode: 0o640 });
  await fs.rename(tempPath, filePath);
}

async function readOrSeedUnlocked(): Promise<Incident[]> {
  await ensureStorageDirs();
  const filePath = getIncidentsFilePath();

  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsedJson: unknown = JSON.parse(raw);
    const validated = IncidentListSchema.safeParse(parsedJson);
    if (validated.success) {
      return validated.data;
    }
    // Recover gracefully if file was malformed: preserve backup and re-seed.
    const backupPath = `${filePath}.corrupt.${Date.now()}`;
    await fs.rename(filePath, backupPath).catch(() => undefined);
    await writeAtomicJson(filePath, SEED_INCIDENTS);
    return [...SEED_INCIDENTS];
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      await writeAtomicJson(filePath, SEED_INCIDENTS);
      return [...SEED_INCIDENTS];
    }
    throw error;
  }
}

export interface IncidentFilters {
  department?: Department;
  severity?: Severity;
  status?: IncidentStatus;
  q?: string;
}

export interface IncidentStats {
  total: number;
  active: number;
  criticalOpen: number;
  dispatched: number;
  resolved: number;
}

export async function listIncidents(
  filters: IncidentFilters = {}
): Promise<Incident[]> {
  return withLock(async () => {
    const all = await readOrSeedUnlocked();
    const query = filters.q?.trim().toLowerCase() ?? "";

    return all
      .filter((item) => {
        if (filters.department && item.department !== filters.department) {
          return false;
        }
        if (filters.severity && item.severity !== filters.severity) {
          return false;
        }
        if (filters.status && item.status !== filters.status) {
          return false;
        }
        if (query) {
          const haystack = [
            item.trackingCode,
            item.location.landmark,
            item.location.city,
            item.authorityName ?? "",
            item.summary,
            item.transcriptOriginal,
            item.transcriptEnglish ?? "",
            item.detectedLanguage,
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(query)) {
            return false;
          }
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  });
}

export async function getIncidentStats(): Promise<IncidentStats> {
  return withLock(async () => {
    const all = await readOrSeedUnlocked();
    let active = 0;
    let criticalOpen = 0;
    let dispatched = 0;
    let resolved = 0;

    for (const item of all) {
      if (item.status === "RESOLVED") {
        resolved += 1;
      } else {
        active += 1;
        if (item.severity === "CRITICAL") {
          criticalOpen += 1;
        }
      }
      if (item.status === "DISPATCHED") {
        dispatched += 1;
      }
    }

    return {
      total: all.length,
      active,
      criticalOpen,
      dispatched,
      resolved,
    };
  });
}

export async function getIncidentById(id: string): Promise<Incident | null> {
  return withLock(async () => {
    const all = await readOrSeedUnlocked();
    return all.find((item) => item.id === id) ?? null;
  });
}

export async function getIncidentByTrackingCode(
  code: string
): Promise<Incident | null> {
  const normalized = code.trim().toUpperCase();
  return withLock(async () => {
    const all = await readOrSeedUnlocked();
    return (
      all.find((item) => item.trackingCode.toUpperCase() === normalized) ?? null
    );
  });
}

function generateUniqueTrackingCode(existing: Incident[]): string {
  const used = new Set(existing.map((i) => i.trackingCode.toUpperCase()));
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const num = crypto.randomInt(1000, 9999);
    const candidate = `TT-${num}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }
  const fallbackNum = crypto.randomInt(10000, 99999);
  return `TT-${fallbackNum}`;
}

export async function createIncident(
  input: CreateIncidentInput
): Promise<Incident> {
  return withLock(async () => {
    const all = await readOrSeedUnlocked();
    const nowIso = new Date().toISOString();
    const routing = getRoutingForCategory(
      input.category,
      input.severity,
      input.location.city,
      input.location.lat,
      input.location.lng
    );
    const trackingCode = generateUniqueTrackingCode(all);

    const newIncident: Incident = {
      id: crypto.randomUUID(),
      trackingCode,
      category: input.category,
      severity: input.severity,
      department: routing.department,
      authorityName: routing.authorityName,
      helpline: routing.helpline,
      emergencyHelpline: routing.emergencyHelpline,
      status: "REPORTED",
      createdAt: nowIso,
      updatedAt: nowIso,
      location: {
        ...input.location,
        city: routing.resolvedCity,
      },
      transcriptOriginal: input.transcriptOriginal,
      transcriptEnglish: input.translatedToEnglish
        ? (input.transcriptEnglish ?? input.transcriptOriginal)
        : null,
      translatedToEnglish: input.translatedToEnglish,
      detectedLanguage: input.detectedLanguage,
      summary: input.summary,
      safetyAdvice: input.safetyAdvice,
      confidence: input.confidence,
      analysisMode: input.analysisMode,
      audioFilename: input.audioFilename ?? null,
      photoFilename: input.photoFilename ?? null,
      auditLog: [
        {
          status: "REPORTED",
          note: `Citizen report filed (${input.translatedToEnglish ? "with English translation" : "Original language only"}) and routed to ${routing.authorityName}.`,
          actor: "TellTown Voice Triage",
          timestamp: nowIso,
        },
      ],
    };

    const validated = IncidentSchema.parse(newIncident);
    const updatedList = [validated, ...all];
    await writeAtomicJson(getIncidentsFilePath(), updatedList);
    return validated;
  });
}

export async function updateIncident(
  id: string,
  input: UpdateIncidentInput
): Promise<Incident | null> {
  return withLock(async () => {
    const all = await readOrSeedUnlocked();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) {
      return null;
    }

    const existing = all[index];
    const nowIso = new Date().toISOString();
    const defaultNote = `Status updated to ${input.status} by ${input.actor}.`;

    const updated: Incident = IncidentSchema.parse({
      ...existing,
      status: input.status,
      updatedAt: nowIso,
      auditLog: [
        ...existing.auditLog,
        {
          status: input.status,
          note: input.note?.trim() || defaultNote,
          actor: input.actor,
          timestamp: nowIso,
        },
      ],
    });

    const nextList = [...all];
    nextList[index] = updated;
    await writeAtomicJson(getIncidentsFilePath(), nextList);
    return updated;
  });
}
