import "dotenv/config";
import { z } from "zod";

const corsOriginsSchema = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  )
  .pipe(
    z.array(z.string().url()).superRefine((origins, ctx) => {
      origins.forEach((origin, index) => {
        try {
          const url = new URL(origin);

          const isValidOrigin =
            ["http:", "https:"].includes(url.protocol) &&
            url.hostname.length > 0 &&
            !url.username &&
            !url.password &&
            (url.pathname === "/" || url.pathname === "") &&
            !url.search &&
            !url.hash;

          if (!isValidOrigin) {
            ctx.addIssue({
              code: "custom",
              path: [index],
              message: `Invalid CORS origin: ${origin}`
            });
          }
        } catch {
          ctx.addIssue({
            code: "custom",
            path: [index],
            message: `Invalid CORS origin: ${origin}`
          });
        }
      });
    })
  )
  .transform((origins) =>
    origins.map((origin) => new URL(origin).origin)
  );

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),

    PORT: z.coerce
      .number()
      .int()
      .min(1)
      .max(65535)
      .default(3000),

    HOST: z
      .string()
      .trim()
      .min(1, "HOST must not be empty")
      .default("127.0.0.1"),

    DATABASE_URL: z
      .string()
      .url()
      .refine(
        (value) => {
          const protocol = new URL(value).protocol;

          return (
            protocol === "postgresql:" ||
            protocol === "postgres:"
          );
        },
        {
          message: "DATABASE_URL must use PostgreSQL protocol"
        }
      ),

    CORS_ORIGINS: corsOriginsSchema
  })
  .superRefine((config, ctx) => {
    if (
      config.NODE_ENV === "production" &&
      config.CORS_ORIGINS.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["CORS_ORIGINS"],
        message: "At least one CORS origin is required in production"
      });
    }

    if (
      config.NODE_ENV === "production" &&
      config.CORS_ORIGINS.length > 0
    ) {
      config.CORS_ORIGINS.forEach((origin, index) => {
        if (!origin.startsWith("https://")) {
          ctx.addIssue({
            code: "custom",
            path: ["CORS_ORIGINS", index],
            message: "Production CORS origins must use HTTPS"
          });
        }
      });
    }
  });

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Invalid environment configuration:",
    result.error.flatten().fieldErrors
  );

  process.exit(1);
}

export const env = result.data;
