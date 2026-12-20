import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { auditLogs, changeRequests, projects } from '@/db/schema';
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
import { calculateExtraCostCents } from '@/lib/money';
import { createChangeRequestSchema } from '@/lib/validations';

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
    const parsed = createChangeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(
        'Invalid change request data',
        formatZodError(parsed.error)
      );
    }

    const extraCostCents =
      parsed.data.classification === 'in_scope'
        ? 0
        : parsed.data.extraCostCents !== undefined
          ? parsed.data.extraCostCents
          : calculateExtraCostCents(
              parsed.data.estimatedHours,
              project.hourlyRateCents
            );

    const [created] = await db
      .insert(changeRequests)
      .values({
        projectId: project.id,
        title: parsed.data.title,
        description: parsed.data.description,
        classification: parsed.data.classification,
        estimatedHours: parsed.data.estimatedHours.toFixed(2),
        extraCostCents,
        status: 'draft',
      })
      .returning();

    const [log] = await db
      .insert(auditLogs)
      .values({
        changeRequestId: created.id,
        actorType: 'freelancer',
        actorName: user.name,
        action: 'created',
        note: `Logged as ${created.classification === 'in_scope' ? 'In Scope' : 'Out of Scope'} (${created.estimatedHours}h).`,
      })
      .returning();

    await db
      .update(projects)
      .set({ updatedAt: new Date() })
      .where(eq(projects.id, project.id));

    return NextResponse.json(
      {
        changeRequest: {
          ...created,
          auditLogs: [log],
          attachments: [],
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return serverError(err, 'Failed to create change request');
  }
}
