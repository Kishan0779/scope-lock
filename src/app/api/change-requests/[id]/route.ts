import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { auditLogs, changeRequests, projects } from '@/db/schema';
import {
  badRequest,
  formatZodError,
  getOwnedChangeRequest,
  notFound,
  parseJsonBody,
  serverError,
  unauthorized,
} from '@/lib/api';
import { getSessionUser } from '@/lib/auth';
import { calculateExtraCostCents } from '@/lib/money';
import { updateChangeRequestSchema } from '@/lib/validations';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const { id } = await params;
    const owned = await getOwnedChangeRequest(id, user.id);
    if (!owned) return notFound('Change request not found');

    const body = await parseJsonBody(request);
    const parsed = updateChangeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(
        'Invalid change request update',
        formatZodError(parsed.error)
      );
    }

    const { changeRequest: existing, project } = owned;
    const nextClassification =
      parsed.data.classification ?? existing.classification;
    const nextEstimatedHours =
      parsed.data.estimatedHours ?? Number(existing.estimatedHours);

    let nextExtraCostCents = existing.extraCostCents;
    if (nextClassification === 'in_scope') {
      nextExtraCostCents = 0;
    } else if (parsed.data.extraCostCents !== undefined) {
      nextExtraCostCents = parsed.data.extraCostCents;
    } else if (
      parsed.data.estimatedHours !== undefined ||
      parsed.data.classification === 'out_of_scope'
    ) {
      nextExtraCostCents = calculateExtraCostCents(
        nextEstimatedHours,
        project.hourlyRateCents
      );
    }

    const updates: Partial<typeof changeRequests.$inferInsert> = {
      updatedAt: new Date(),
      classification: nextClassification,
      estimatedHours: nextEstimatedHours.toFixed(2),
      extraCostCents: nextExtraCostCents,
    };
    if (parsed.data.title !== undefined) updates.title = parsed.data.title;
    if (parsed.data.description !== undefined)
      updates.description = parsed.data.description;
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;

    const [updated] = await db
      .update(changeRequests)
      .set(updates)
      .where(eq(changeRequests.id, existing.id))
      .returning();

    if (
      parsed.data.status !== undefined &&
      parsed.data.status !== existing.status &&
      (parsed.data.status === 'approved' ||
        parsed.data.status === 'deferred' ||
        parsed.data.status === 'rejected')
    ) {
      await db.insert(auditLogs).values({
        changeRequestId: existing.id,
        actorType: 'freelancer',
        actorName: user.name,
        action: parsed.data.status,
        note: `Status updated manually to ${parsed.data.status}.`,
      });
    }

    await db
      .update(projects)
      .set({ updatedAt: new Date() })
      .where(eq(projects.id, project.id));

    return NextResponse.json({ changeRequest: updated });
  } catch (err) {
    return serverError(err, 'Failed to update change request');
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
    const owned = await getOwnedChangeRequest(id, user.id);
    if (!owned) return notFound('Change request not found');

    await db
      .delete(changeRequests)
      .where(eq(changeRequests.id, owned.changeRequest.id));

    await db
      .update(projects)
      .set({ updatedAt: new Date() })
      .where(eq(projects.id, owned.project.id));

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, 'Failed to delete change request');
  }
}
