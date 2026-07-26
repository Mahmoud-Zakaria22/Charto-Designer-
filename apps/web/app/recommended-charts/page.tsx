import { notFound } from "next/navigation";

import { RECOMMENDED_CHARTS_FIXTURE } from "@/features/recommended-charts/fixtures";
import { RecommendedChartsWorkspace } from "@/features/recommended-charts/recommended-charts-workspace";

export default function RecommendedChartsPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return <RecommendedChartsWorkspace {...RECOMMENDED_CHARTS_FIXTURE} />;
}
