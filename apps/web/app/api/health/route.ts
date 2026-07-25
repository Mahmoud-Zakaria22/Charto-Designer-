import { webEnvironment } from "@/src/environment";

export const dynamic = "force-dynamic";

export async function GET() {
  void webEnvironment.PYTHON_API_URL;

  return Response.json({
    service: "charto-web",
    status: "ok",
    version: "0.1.0",
  });
}
