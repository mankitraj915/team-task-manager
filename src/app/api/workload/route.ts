import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-utils";
import { redis } from "@/lib/redis";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();

    const cachedWorkload = await redis.get("team-workload");
    if (cachedWorkload) {
      return NextResponse.json({ workload: cachedWorkload, cacheStatus: "CACHE_HIT" });
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        assignedTasks: {
          where: { status: "IN_PROGRESS" },
          select: { id: true },
        },
      },
      orderBy: { name: "asc" },
    });

    const workload = users.map((u) => ({
      id: u.id,
      name: u.name || u.email.split("@")[0],
      email: u.email,
      role: u.role,
      inProgressCount: u.assignedTasks.length,
    }));

    await redis.set("team-workload", workload, { ex: 60 });

    return NextResponse.json({ workload, cacheStatus: "CACHE_MISS" });
  } catch {
    return serverErrorResponse();
  }
}
