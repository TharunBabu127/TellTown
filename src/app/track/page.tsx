"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { TopNav } from "@/components/TopNav";
import { TRACKING_CODE_REGEX } from "@/types/incident";

const SAMPLE_CODES = ["TT-4821", "TT-4822", "TT-4823", "TT-4824"];

export default function TrackLookupPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!TRACKING_CODE_REGEX.test(normalized)) {
      setError("Enter a valid tracking ID like TT-4821.");
      return;
    }
    setError(null);
    router.push(`/track/${normalized}`);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <TopNav mode="local-demo" activeRoute="track" maxWidthClass="max-w-md" />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 space-y-5">
        <div className="rounded-xl border border-border-civic bg-surface p-5 space-y-4">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-ink-primary">
              Track Safety Report
            </h1>
            <p className="mt-1 text-xs text-ink-secondary">
              Enter your TellTown tracking ID to see real-time authority verification
              and field crew dispatch status.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="tracking-input"
                className="block text-xs font-bold text-ink-secondary mb-1.5"
              >
                Tracking ID
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                <input
                  id="tracking-input"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="TT-4821"
                  className="w-full min-h-[48px] rounded-xl border border-border-civic bg-canvas pl-9 pr-3 font-mono text-base font-bold uppercase text-ink-primary"
                />
              </div>
              {error && (
                <p className="mt-1.5 text-xs font-semibold text-hazard-red">
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-ink-primary px-4 py-2.5 text-sm font-bold text-white civic-transition hover:bg-neutral-800"
            >
              <span>Check Status</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="pt-2 border-t border-border-civic">
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary mb-2">
              Active Demo Reports
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_CODES.map((sample) => (
                <Link
                  key={sample}
                  href={`/track/${sample}`}
                  className="rounded-lg border border-border-civic bg-canvas px-3 py-1.5 font-mono text-xs font-bold text-dispatch-blue hover:border-dispatch-blue"
                >
                  {sample}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
