import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

import { RECOMMENDED_CHARTS_FIXTURE } from "@/features/recommended-charts/fixtures";

const RecommendedChartsWorkspace = dynamic(() =>
  import("@/features/recommended-charts/recommended-charts-workspace").then(
    (module) => module.RecommendedChartsWorkspace,
  ),
);

export default function RecommendedChartsPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return <RecommendedChartsWorkspace {...RECOMMENDED_CHARTS_FIXTURE} />;
}
