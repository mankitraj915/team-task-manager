import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function getCurrentUser() {
  const session = await auth();

  if (!session?.user?.id) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
    },
  });

  return user;
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
}

export function forbiddenResponse() {
  return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
}

export function notFoundResponse(resource: string) {
  return NextResponse.json({ error: `${resource} not found` }, { status: 404 });
}

export function validationErrorResponse(errors: unknown) {
  return NextResponse.json({ error: "Validation failed", details: errors }, { status: 400 });
}

export function serverErrorResponse(message = "Internal server error") {
  return NextResponse.json({ error: message }, { status: 500 });
}
