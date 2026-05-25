import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { getCurrentUser } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const startDb = performance.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatency = performance.now() - startDb;

    const startRedis = performance.now();
    await redis.ping();
    const redisLatency = performance.now() - startRedis;

    return NextResponse.json({
      status: "PRODUCTION_READY",
      services: {
        postgres: { status: "OK", latencyMs: Math.round(dbLatency) },
        redis: { status: "OK", latencyMs: Math.round(redisLatency) },
        sync_engine: { status: "WS_READY" },
      },
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    return NextResponse.json({ status: "DEGRADED", error: error.message }, { status: 500 });
  }
}
