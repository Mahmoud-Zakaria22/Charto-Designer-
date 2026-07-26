import { notFound } from "next/navigation";

import { ChartMigrationWorkspace } from "@/features/chart-editor/chart-migration-workspace";

export default function ChartMigrationPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return <ChartMigrationWorkspace />;
}
