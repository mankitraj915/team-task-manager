"use server";

import { prisma } from "@/lib/prisma";

export async function getRecentAuditLogs() {
  try {
    const logs = await prisma.auditLog.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { name: true, email: true },
        },
      },
    });
    return { logs };
  } catch (error) {
    return { error: "Failed to fetch audit logs" };
  }
}
