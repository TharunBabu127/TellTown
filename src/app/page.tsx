import { getGroqApiKey } from "@/lib/ai/groq-provider";
import { CitizenReporter } from "@/components/CitizenReporter";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const mode = getGroqApiKey() ? "live-groq" : "local-demo";
  return <CitizenReporter initialMode={mode} />;
}
