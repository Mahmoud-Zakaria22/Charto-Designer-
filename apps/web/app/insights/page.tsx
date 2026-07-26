import { notFound } from "next/navigation";

import { InsightPanel } from "@/features/insights/insight-panel";
import { INSIGHT_FIXTURES } from "@/features/insights/fixtures";
import { InsightProviderControls } from "@/features/insights/provider-controls";

export default function InsightsPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return (
    <>
      <InsightPanel />
      <InsightProviderControls initialInsights={INSIGHT_FIXTURES} />
    </>
  );
}
