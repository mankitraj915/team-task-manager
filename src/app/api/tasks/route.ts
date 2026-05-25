import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { TaskStatus, Priority } from "@/generated/prisma/client";
import {
  getCurrentUser,
  unauthorizedResponse,
  validationErrorResponse,
  serverErrorResponse,
} from "@/lib/api-utils";
import { createTaskSchema } from "@/lib/validations/task";
import { pusherServer } from "@/lib/pusher-bus";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const projectId = searchParams.get("projectId");
    const search = searchParams.get("search");
    const assignedTo = searchParams.get("assignedTo");

    const where: Record<string, unknown> = {};

    if (user.role !== "ADMIN") {
      where.assignedTo = user.id;
    }

    if (status) {
      where.status = status as TaskStatus;
    }

    if (priority) {
      where.priority = priority as Priority;
    }

    if (projectId) {
      where.projectId = projectId;
    }

    if (assignedTo && user.role === "ADMIN") {
      where.assignedTo = assignedTo;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ tasks });
  } catch {
    return serverErrorResponse();
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const parsed = createTaskSchema.safeParse(body);

    if (!parsed.success) {
      return validationErrorResponse(parsed.error.flatten().fieldErrors);
    }

    const project = await prisma.project.findUnique({
      where: { id: parsed.data.projectId },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (user.role !== "ADMIN" && parsed.data.assignedTo && parsed.data.assignedTo !== user.id) {
      return NextResponse.json(
        { error: "Members can only assign tasks to themselves" },
        { status: 403 }
      );
    }

    const task = await prisma.task.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        status: (parsed.data.status as TaskStatus) ?? undefined,
        priority: (parsed.data.priority as Priority) ?? undefined,
        dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
        assignedTo: parsed.data.assignedTo,
        projectId: parsed.data.projectId,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    const idempotencyKey = body.idempotencyKey || null;
    await pusherServer.trigger("taskforge-sync", "task-created", { task, idempotencyKey });

    return NextResponse.json({ task }, { status: 201 });
  } catch {
    return serverErrorResponse();
  }
}
