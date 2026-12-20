import { NextResponse } from 'next/server';
import { asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import {
  attachments,
  auditLogs,
  changeRequests,
  projects,
  scopeItems,
} from '@/db/schema';
import {
  badRequest,
  formatZodError,
  getOwnedProject,
  notFound,
  parseJsonBody,
  serverError,
  unauthorized,
} from '@/lib/api';
import { signAttachments } from '@/lib/attachments';
import { getSessionUser } from '@/lib/auth';
import { computeProjectBudgetRollup } from '@/lib/money';
import { updateProjectSchema } from '@/lib/validations';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const { id } = await params;
    const project = await getOwnedProject(id, user.id);
    if (!project) return notFound('Project not found');

    const [items, requests] = await Promise.all([
      db
        .select()
        .from(scopeItems)
        .where(eq(scopeItems.projectId, project.id))
        .orderBy(asc(scopeItems.sortOrder), asc(scopeItems.createdAt)),
      db
        .select()
        .from(changeRequests)
        .where(eq(changeRequests.projectId, project.id))
        .orderBy(desc(changeRequests.createdAt)),
    ]);

    const crIds = requests.map((r) => r.id);
    const [logs, rawAttachments] =
      crIds.length > 0
        ? await Promise.all([
            db
              .select()
              .from(auditLogs)
              .where(inArray(auditLogs.changeRequestId, crIds))
              .orderBy(asc(auditLogs.createdAt)),
            db
              .select()
              .from(attachments)
              .where(inArray(attachments.changeRequestId, crIds))
              .orderBy(asc(attachments.createdAt)),
          ])
        : [[], []];

    const signedAttachments = await signAttachments(rawAttachments);

    const enrichedRequests = requests.map((cr) => ({
      ...cr,
      auditLogs: logs.filter((l) => l.changeRequestId === cr.id),
      attachments: signedAttachments.filter((a) => a.changeRequestId === cr.id),
    }));

    const budget = computeProjectBudgetRollup(
      project.originalBudgetCents,
      requests
    );

    return NextResponse.json({
      project,
      budget,
      scopeItems: items,
      changeRequests: enrichedRequests,
    });
  } catch (err) {
    return serverError(err, 'Failed to fetch project');
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const { id } = await params;
    const existing = await getOwnedProject(id, user.id);
    if (!existing) return notFound('Project not found');

    const body = await parseJsonBody(request);
    const parsed = updateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid project update data', formatZodError(parsed.error));
    }

    const updates: Partial<typeof projects.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.clientName !== undefined)
      updates.clientName = parsed.data.clientName;
    if (parsed.data.clientEmail !== undefined)
      updates.clientEmail = parsed.data.clientEmail || null;
    if (parsed.data.currency !== undefined)
      updates.currency = parsed.data.currency;
    if (parsed.data.originalBudgetCents !== undefined)
      updates.originalBudgetCents = parsed.data.originalBudgetCents;
    if (parsed.data.hourlyRateCents !== undefined)
      updates.hourlyRateCents = parsed.data.hourlyRateCents;
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;

    const [updated] = await db
      .update(projects)
      .set(updates)
      .where(eq(projects.id, existing.id))
      .returning();

    return NextResponse.json({ project: updated });
  } catch (err) {
    return serverError(err, 'Failed to update project');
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
    const existing = await getOwnedProject(id, user.id);
    if (!existing) return notFound('Project not found');

    await db.delete(projects).where(eq(projects.id, existing.id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, 'Failed to delete project');
  }
}
