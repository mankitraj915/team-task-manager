import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, unauthorizedResponse, serverErrorResponse } from "@/lib/api-utils";
import { pusherServer } from "@/lib/pusher-bus";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();

    const { taskIds, updates, idempotencyKey } = await request.json();

    if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
      return NextResponse.json({ error: "Invalid task IDs" }, { status: 400 });
    }

    if (user.role !== "ADMIN") {
      const unauthorizedTasks = await prisma.task.count({
        where: {
          id: { in: taskIds },
          assignedTo: { not: user.id }
        }
      });

      if (unauthorizedTasks > 0 || updates.assignedTo !== undefined) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    let retries = 3;
    let updatedTasks: any;

    while (retries > 0) {
      try {
        updatedTasks = await prisma.$transaction(async (tx) => {
          await tx.task.updateMany({
            where: { id: { in: taskIds } },
            data: updates,
          });

          return tx.task.findMany({
            where: { id: { in: taskIds } },
            include: { assignee: true, project: true },
          });
        }, { timeout: 10000 });
        break;
      } catch (e: any) {
        if (e.code === 'P2034' && retries > 1) {
          retries--;
          await new Promise(r => setTimeout(r, 100 * (4 - retries)));
        } else {
          throw e;
        }
      }
    }

    await pusherServer.trigger("taskforge-sync", "tasks-bulk-updated", { tasks: updatedTasks, idempotencyKey });

    return NextResponse.json({ tasks: updatedTasks });
  } catch (error) {
    return serverErrorResponse();
  }
}
