
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum([
    "development",
    "production",
    "test"
  ]).default("development"),

  PORT: z.coerce.number()
    .int()
    .min(1)
    .max(65535)
    .default(3000),

  HOST: z.string().default("127.0.0.1"),

  DATABASE_URL: z.string().url(),

  CORS_ORIGINS: z.string()
    .default("")
    .transform((value) =>
        value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    )
    .superRefine((origins, ctx) => {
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
    .transform((origins) =>
        origins.map((origin) => new URL(origin).origin)
    )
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
