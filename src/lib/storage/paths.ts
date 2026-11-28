import fs from "fs/promises";
import path from "path";

export function getDataDir(): string {
  const configured = process.env.TELLTOWN_DATA_DIR?.trim();
  if (configured) {
    return path.resolve(configured);
  }
  return path.join(process.cwd(), "data");
}

export function getUploadsDir(): string {
  return path.join(getDataDir(), "uploads");
}

export function getIncidentsFilePath(): string {
  return path.join(getDataDir(), "incidents.json");
}

export async function ensureStorageDirs(): Promise<void> {
  await fs.mkdir(getDataDir(), { recursive: true });
  await fs.mkdir(getUploadsDir(), { recursive: true });
}
