import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

import { MANUAL_EDITOR_FIXTURE } from "@/features/manual-chart-editor/fixtures";

const ManualChartEditor = dynamic(() =>
  import("@/features/manual-chart-editor/manual-chart-editor").then(
    (module) => module.ManualChartEditor,
  ),
);

export default function ManualChartEditorPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return <ManualChartEditor {...MANUAL_EDITOR_FIXTURE} />;
}
