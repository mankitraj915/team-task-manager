import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const startTime = Date.now();

export async function GET() {
  let dbStatus = "disconnected";
  let latency = 0;

  try {
    const start = performance.now();
    await prisma.$queryRaw`SELECT 1`;
    latency = Math.round(performance.now() - start);
    dbStatus = "connected";
  } catch {
    dbStatus = "error";
  }

  const uptimeMs = Date.now() - startTime;
  const uptimeSeconds = Math.floor(uptimeMs / 1000);
  const memoryUsage = process.memoryUsage();

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: `${uptimeSeconds}s`,
    database: {
      pool_status: dbStatus,
      latency_ms: latency,
    },
    memory_usage: {
      rss: Math.round(memoryUsage.rss / 1024 / 1024) + "MB",
      heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + "MB",
      heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + "MB",
    },
    version: "1.0.0",
  });
}
