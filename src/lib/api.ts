import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { changeRequests, projects } from '@/db/schema';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function badRequest(message: string, details?: unknown) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status: 400 }
  );
}

export function unauthorized(message = 'Authentication required') {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbidden(message = 'Forbidden') {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function notFound(message = 'Resource not found') {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function conflict(message: string) {
  return NextResponse.json({ error: message }, { status: 409 });
}

export function serverError(err: unknown, fallback = 'Internal server error') {
  console.error('[API Error]', err);
  return NextResponse.json({ error: fallback }, { status: 500 });
}

export function formatZodError(error: ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function getOwnedProject(projectId: string, userId: string) {
  if (!isUuid(projectId)) return null;
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);
  return project ?? null;
}

export async function getOwnedChangeRequest(
  changeRequestId: string,
  userId: string
) {
  if (!isUuid(changeRequestId)) return null;
  const [row] = await db
    .select({
      changeRequest: changeRequests,
      project: projects,
    })
    .from(changeRequests)
    .innerJoin(projects, eq(changeRequests.projectId, projects.id))
    .where(
      and(
        eq(changeRequests.id, changeRequestId),
        eq(projects.userId, userId)
      )
    )
    .limit(1);
  return row ?? null;
}
