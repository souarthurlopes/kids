import { createChildAccessHandler } from "./handler.ts";
const env = (key: string) => Deno.env.get(key) || "";
Deno.serve(
  createChildAccessHandler({
    url: env("SUPABASE_URL"),
    anon: env("SUPABASE_ANON_KEY"),
    service: env("SUPABASE_SERVICE_ROLE_KEY"),
    schema: env("POWER_KIDS_DB_SCHEMA") || "public",
    emailDomain: env("CHILD_AUTH_EMAIL_DOMAIN").trim().toLowerCase(),
    rateSalt: env("CHILD_LOGIN_RATE_SALT"),
    origins: env("CHILD_AUTH_ALLOWED_ORIGINS")
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean),
  }),
);
