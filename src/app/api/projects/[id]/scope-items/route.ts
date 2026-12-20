import { NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { projects, scopeItems } from '@/db/schema';
import {
  badRequest,
  formatZodError,
  getOwnedProject,
  notFound,
  parseJsonBody,
  serverError,
  unauthorized,
} from '@/lib/api';
import { getSessionUser } from '@/lib/auth';
import { createScopeItemSchema } from '@/lib/validations';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const { id } = await params;
    const project = await getOwnedProject(id, user.id);
    if (!project) return notFound('Project not found');

    const body = await parseJsonBody(request);
    const parsed = createScopeItemSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid scope item data', formatZodError(parsed.error));
    }

    let sortOrder = parsed.data.sortOrder;
    if (sortOrder === undefined) {
      const [maxRow] = await db
        .select({
          maxOrder: sql<number>`coalesce(max(${scopeItems.sortOrder}), -1)::int`,
        })
        .from(scopeItems)
        .where(eq(scopeItems.projectId, project.id));
      sortOrder = (maxRow?.maxOrder ?? -1) + 1;
    }

    const [created] = await db
      .insert(scopeItems)
      .values({
        projectId: project.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        sortOrder,
      })
      .returning();

    await db
      .update(projects)
      .set({ updatedAt: new Date() })
      .where(eq(projects.id, project.id));

    return NextResponse.json({ scopeItem: created }, { status: 201 });
  } catch (err) {
    return serverError(err, 'Failed to create scope item');
  }
}
