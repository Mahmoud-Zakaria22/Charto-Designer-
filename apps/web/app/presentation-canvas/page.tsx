import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

const PresentationWorkspace = dynamic(() =>
  import("@/features/presentations/presentation-workspace").then(
    (module) => module.PresentationWorkspace,
  ),
);

export default function PresentationCanvasPage() {
  if (process.env.CHARTO_VISUAL_TEST !== "1") notFound();
  return <PresentationWorkspace />;
}
