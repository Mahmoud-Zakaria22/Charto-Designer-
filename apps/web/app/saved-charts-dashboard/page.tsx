import { notFound } from "next/navigation";

import { SavedChartsDashboard } from "@/features/dashboard/saved-charts-dashboard";

export default function SavedChartsDashboardPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return <SavedChartsDashboard />;
}
