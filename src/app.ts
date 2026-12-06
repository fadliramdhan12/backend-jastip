import Fastify from "fastify";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import cors from "@fastify/cors";

import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";
import healthRoutes from "./routes/health.routes.js";

export function buildApp() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === "production" ? "warn" : "info",
      redact: [
        "req.headers.authorization",
        "req.headers.cookie",
        "res.headers.set-cookie"
      ]
    },
    bodyLimit: 1024 * 1024,
    trustProxy: false
  });

  // Security headers
  app.register(helmet);

  // CORS configuration
  app.register(cors, {
    origin: env.CORS_ORIGINS.length > 0
      ? env.CORS_ORIGINS
      : false,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-CSRF-Token"
    ]
  });

  // Global rate limiting
  app.register(rateLimit, {
    max: 100,
    timeWindow: "1 minute"
  });

  // API routes
  app.register(healthRoutes, {
    prefix: "/api/v1"
  });

  // Not found handler
  app.setNotFoundHandler((request, reply) => {
    return reply.status(404).send({
      success: false,
      message: "Resource not found"
    });
  });

  // Global error handler
  app.setErrorHandler((error, request, reply) => {
    const candidateStatusCode =
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      typeof error.statusCode === "number"
        ? error.statusCode
        : 500;

    const statusCode =
      candidateStatusCode >= 400 && candidateStatusCode < 500
        ? candidateStatusCode
        : 500;

    if (statusCode >= 500) {
      request.log.error(
        {
          errorName:
            error instanceof Error
              ? error.name
              : "UnknownError"
        },
        "Internal server error"
      );
    }

    return reply.status(statusCode).send({
      success: false,
      message:
        statusCode === 500
          ? "Internal server error"
          : "Request could not be processed"
    });
  });

  // Database lifecycle
  app.addHook("onClose", async () => {
    await prisma.$disconnect();
  });

  return app;
}
