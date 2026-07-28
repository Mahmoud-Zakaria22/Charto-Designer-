import { z } from "zod";

const webEnvironmentSchema = z.object({
  CHARTO_LOCAL_DEV_AUTH: z.enum(["0", "1"]).default("0"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1).optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  PYTHON_API_URL: z.url().default("http://localhost:8000"),
});

export const webEnvironment = webEnvironmentSchema.parse({
  CHARTO_LOCAL_DEV_AUTH: process.env.CHARTO_LOCAL_DEV_AUTH,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  PYTHON_API_URL: process.env.PYTHON_API_URL,
});
