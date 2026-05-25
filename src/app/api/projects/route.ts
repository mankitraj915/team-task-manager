import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  validationErrorResponse,
  serverErrorResponse,
} from "@/lib/api-utils";
import { createProjectSchema } from "@/lib/validations/project";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");

    const where =
      user.role === "ADMIN"
        ? search
          ? { name: { contains: search, mode: "insensitive" as const } }
          : {}
        : {
            tasks: { some: { assignedTo: user.id } },
            ...(search
              ? { name: { contains: search, mode: "insensitive" as const } }
              : {}),
          };

    const projects = await prisma.project.findMany({
      where,
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { tasks: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ projects });
  } catch {
    return serverErrorResponse();
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorizedResponse();
    if (user.role !== "ADMIN") return forbiddenResponse();

    const body = await request.json();
    const parsed = createProjectSchema.safeParse(body);

    if (!parsed.success) {
      return validationErrorResponse(parsed.error.flatten().fieldErrors);
    }

    const project = await prisma.project.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        ownerId: user.id,
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { tasks: true } },
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch {
    return serverErrorResponse();
  }
}
