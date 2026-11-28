import { AdminDashboard } from "@/components/AdminDashboard";
import { getGroqApiKey } from "@/lib/ai/groq-provider";
import { getIncidentStats, listIncidents } from "@/lib/storage/incident-repo";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [incidents, stats] = await Promise.all([
    listIncidents(),
    getIncidentStats(),
  ]);
  const mode = getGroqApiKey() ? "live-groq" : "local-demo";

  return (
    <AdminDashboard
      initialIncidents={incidents}
      initialStats={stats}
      initialMode={mode}
    />
  );
}
