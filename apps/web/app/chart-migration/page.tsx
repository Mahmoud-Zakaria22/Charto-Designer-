import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

const ChartMigrationWorkspace = dynamic(() =>
  import("@/features/chart-editor/chart-migration-workspace").then(
    (module) => module.ChartMigrationWorkspace,
  ),
);

export default function ChartMigrationPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return <ChartMigrationWorkspace />;
}
