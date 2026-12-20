import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { projects, scopeItems } from '@/db/schema';
import {
  badRequest,
  formatZodError,
  isUuid,
  notFound,
  parseJsonBody,
  serverError,
  unauthorized,
} from '@/lib/api';
import { getSessionUser } from '@/lib/auth';
import { updateScopeItemSchema } from '@/lib/validations';

async function getOwnedScopeItem(scopeItemId: string, userId: string) {
  if (!isUuid(scopeItemId)) return null;
  const [row] = await db
    .select({ scopeItem: scopeItems, project: projects })
    .from(scopeItems)
    .innerJoin(projects, eq(scopeItems.projectId, projects.id))
    .where(and(eq(scopeItems.id, scopeItemId), eq(projects.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const { id } = await params;
    const owned = await getOwnedScopeItem(id, user.id);
    if (!owned) return notFound('Scope item not found');

    const body = await parseJsonBody(request);
    const parsed = updateScopeItemSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid scope item update', formatZodError(parsed.error));
    }

    const updates: Partial<typeof scopeItems.$inferInsert> = {};
    if (parsed.data.title !== undefined) updates.title = parsed.data.title;
    if (parsed.data.description !== undefined)
      updates.description = parsed.data.description;
    if (parsed.data.isCompleted !== undefined)
      updates.isCompleted = parsed.data.isCompleted;
    if (parsed.data.sortOrder !== undefined)
      updates.sortOrder = parsed.data.sortOrder;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ scopeItem: owned.scopeItem });
    }

    const [updated] = await db
      .update(scopeItems)
      .set(updates)
      .where(eq(scopeItems.id, owned.scopeItem.id))
      .returning();

    return NextResponse.json({ scopeItem: updated });
  } catch (err) {
    return serverError(err, 'Failed to update scope item');
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const { id } = await params;
    const owned = await getOwnedScopeItem(id, user.id);
    if (!owned) return notFound('Scope item not found');

    await db.delete(scopeItems).where(eq(scopeItems.id, owned.scopeItem.id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, 'Failed to delete scope item');
  }
}
