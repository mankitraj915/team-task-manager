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
import { updateProjectSchema } from "@/lib/validations/project";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        tasks: {
          include: {
            assignee: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { tasks: true } },
      },
    });

    if (!project) return notFoundResponse("Project");

    if (user.role !== "ADMIN") {
      const hasAssignedTask = project.tasks.some(
        (task) => task.assignedTo === user.id
      );
      if (!hasAssignedTask) return forbiddenResponse();
    }

    return NextResponse.json({ project });
  } catch {
    return serverErrorResponse();
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();
    if (user.role !== "ADMIN") return forbiddenResponse();

    const { id } = await context.params;

    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return notFoundResponse("Project");

    const body = await request.json();
    const parsed = updateProjectSchema.safeParse(body);

    if (!parsed.success) {
      return validationErrorResponse(parsed.error.flatten().fieldErrors);
    }

    const project = await prisma.project.update({
      where: { id },
      data: parsed.data,
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { tasks: true } },
      },
    });

    return NextResponse.json({ project });
  } catch {
    return serverErrorResponse();
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();
    if (user.role !== "ADMIN") return forbiddenResponse();

    const { id } = await context.params;

    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return notFoundResponse("Project");

    await prisma.project.delete({ where: { id } });

    return NextResponse.json({ message: "Project deleted successfully" });
  } catch {
    return serverErrorResponse();
  }
}
