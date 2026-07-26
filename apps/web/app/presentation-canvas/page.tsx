import { notFound } from "next/navigation";

import { PresentationWorkspace } from "@/features/presentations/presentation-workspace";

export default function PresentationCanvasPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return <PresentationWorkspace />;
}
