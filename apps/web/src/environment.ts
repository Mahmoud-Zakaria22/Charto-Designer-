import { z } from "zod";

const webEnvironmentSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  PYTHON_API_URL: z.url().default("http://localhost:8000"),
});

export const webEnvironment = webEnvironmentSchema.parse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  PYTHON_API_URL: process.env.PYTHON_API_URL,
});
