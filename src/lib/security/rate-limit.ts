import { NextRequest } from "next/server";

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
let lastPrune = Date.now();

function pruneStaleBuckets(now: number): void {
  if (now - lastPrune < WINDOW_MS) return;
  lastPrune = now;
  for (const [key, entry] of buckets.entries()) {
    const active = entry.timestamps.filter((ts) => now - ts < WINDOW_MS);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      entry.timestamps = active;
    }
  }
}

export function extractClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first && first.length <= 64) {
      return first;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length <= 64) {
    return realIp;
  }
  return "127.0.0.1";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  request: NextRequest,
  bucketName: string,
  limit: number = MAX_REQUESTS_PER_WINDOW
): RateLimitResult {
  const now = Date.now();
  pruneStaleBuckets(now);

  const ip = extractClientIp(request);
  const key = `${bucketName}:${ip}`;
  const entry = buckets.get(key) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((ts) => now - ts < WINDOW_MS);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000)
    );
    entry.timestamps = recent;
    buckets.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  entry.timestamps = recent;
  buckets.set(key, entry);
  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSeconds: 0,
  };
}
