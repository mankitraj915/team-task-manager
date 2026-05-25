import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  validationErrorResponse,
  serverErrorResponse,
} from "@/lib/api-utils";
import { updateTaskSchema } from "@/lib/validations/task";
import { pusherServer } from "@/lib/pusher-bus";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: {
          select: {
            id: true,
            name: true,
            owner: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!task) return notFoundResponse("Task");

    if (user.role !== "ADMIN" && task.assignedTo !== user.id) {
      return forbiddenResponse();
    }

    return NextResponse.json({ task });
  } catch {
    return serverErrorResponse();
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;

    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) return notFoundResponse("Task");

    if (user.role !== "ADMIN" && existing.assignedTo !== user.id) {
      return forbiddenResponse();
    }

    const body = await request.json();
    const parsed = updateTaskSchema.safeParse(body);

    if (!parsed.success) {
      return validationErrorResponse(parsed.error.flatten().fieldErrors);
    }

    if (user.role !== "ADMIN" && parsed.data.assignedTo !== undefined) {
      return NextResponse.json(
        { error: "Members cannot reassign tasks" },
        { status: 403 }
      );
    }

    const updateData: Record<string, unknown> = {};

    if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
    if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
    if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
    if (parsed.data.priority !== undefined) updateData.priority = parsed.data.priority;
    if (parsed.data.projectId !== undefined) updateData.projectId = parsed.data.projectId;

    if (parsed.data.dueDate !== undefined) {
      updateData.dueDate = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;
    }

    if (parsed.data.assignedTo !== undefined && user.role === "ADMIN") {
      updateData.assignedTo = parsed.data.assignedTo;
    }

    const task = await prisma.task.update({
      where: { id },
      data: updateData,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    const idempotencyKey = body.idempotencyKey || null;
    await pusherServer.trigger("taskforge-sync", "task-moved", { task, idempotencyKey });

    return NextResponse.json({ task });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return notFoundResponse("Task");
    }
    return serverErrorResponse();
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();
    if (user.role !== "ADMIN") return forbiddenResponse();

    const { id } = await context.params;

    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) return notFoundResponse("Task");

    await prisma.task.delete({ where: { id } });
    await pusherServer.trigger("taskforge-sync", "task-deleted", { taskId: id });

    return NextResponse.json({ message: "Task deleted successfully" });
  } catch {
    return serverErrorResponse();
  }
}
