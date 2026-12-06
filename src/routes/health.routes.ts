import type { FastifyPluginAsync } from "fastify";
import { prisma } from "../lib/prisma.js";

const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/health", async (request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;

      return reply.status(200).send({
        success: true,
        message: "API and database are healthy",
        data: {
          api: "operational",
          database: "connected"
        }
      });
    } catch (error) {
      request.log.error(
        {
          errorName:
            error instanceof Error
              ? error.name
              : "UnknownError"
        },
        "Database health check failed"
      );

      return reply.status(503).send({
        success: false,
        message: "Service temporarily unavailable",
        data: {
          api: "operational",
          database: "unavailable"
        }
      });
    }
  });
};

export default healthRoutes;
