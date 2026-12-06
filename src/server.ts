import { env } from "./config/env.js";
import { buildApp } from "./app.js";

const app = buildApp();

async function startServer(): Promise<void> {
  try {
    await app.listen({
      port: env.PORT,
      host: env.HOST
    });

    app.log.info(
      `Backend Jastip running at http://${env.HOST}:${env.PORT}`
    );
  } catch (error) {
    app.log.error(
      {
        errorName:
          error instanceof Error
            ? error.name
            : "UnknownError"
      },
      "Failed to start Backend Jastip"
    );

    await app.close().catch(() => undefined);

    process.exitCode = 1;
  }
}

async function shutdown(signal: string): Promise<void> {
  app.log.info(`Received ${signal}. Shutting down server...`);

  try {
    await app.close();

    app.log.info("Server shutdown completed");
  } catch (error) {
    app.log.error(
      {
        errorName:
          error instanceof Error
            ? error.name
            : "UnknownError"
      },
      "Server shutdown failed"
    );

    process.exitCode = 1;
  }
}

process.once("SIGINT", () => {
  void shutdown("SIGINT");
});

process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});

await startServer();
