import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

const SavedChartsDashboard = dynamic(() =>
  import("@/features/dashboard/saved-charts-dashboard").then(
    (module) => module.SavedChartsDashboard,
  ),
);

export default function SavedChartsDashboardPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return <SavedChartsDashboard />;
}
