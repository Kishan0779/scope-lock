import { NextResponse } from 'next/server';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import {
  attachments,
  auditLogs,
  changeRequests,
  projects,
  scopeItems,
  users,
} from '@/db/schema';
import {
  badRequest,
  conflict,
  formatZodError,
  notFound,
  parseJsonBody,
  serverError,
} from '@/lib/api';
import { signAttachments } from '@/lib/attachments';
import { publicApprovalDecisionSchema } from '@/lib/validations';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token || token.length < 16) {
      return notFound('Invalid approval link');
    }

    const [row] = await db
      .select({
        changeRequest: {
          id: changeRequests.id,
          projectId: changeRequests.projectId,
          title: changeRequests.title,
          description: changeRequests.description,
          classification: changeRequests.classification,
          estimatedHours: changeRequests.estimatedHours,
          extraCostCents: changeRequests.extraCostCents,
          status: changeRequests.status,
          tokenExpiresAt: changeRequests.tokenExpiresAt,
          clientDecisionNote: changeRequests.clientDecisionNote,
          decidedAt: changeRequests.decidedAt,
          createdAt: changeRequests.createdAt,
        },
        project: {
          id: projects.id,
          name: projects.name,
          clientName: projects.clientName,
          currency: projects.currency,
          originalBudgetCents: projects.originalBudgetCents,
          hourlyRateCents: projects.hourlyRateCents,
        },
        owner: {
          name: users.name,
          businessName: users.businessName,
        },
      })
      .from(changeRequests)
      .innerJoin(projects, eq(changeRequests.projectId, projects.id))
      .innerJoin(users, eq(projects.userId, users.id))
      .where(eq(changeRequests.approvalToken, token))
      .limit(1);

    if (!row) {
      return notFound('This approval link is invalid or has been removed.');
    }

    const isExpired =
      row.changeRequest.tokenExpiresAt !== null &&
      row.changeRequest.tokenExpiresAt.getTime() < Date.now() &&
      row.changeRequest.decidedAt === null;

    const [baselineScope, rawAttachments, history] = await Promise.all([
      db
        .select({
          id: scopeItems.id,
          title: scopeItems.title,
          description: scopeItems.description,
          isCompleted: scopeItems.isCompleted,
          sortOrder: scopeItems.sortOrder,
        })
        .from(scopeItems)
        .where(eq(scopeItems.projectId, row.project.id))
        .orderBy(asc(scopeItems.sortOrder), asc(scopeItems.createdAt)),
      db
        .select()
        .from(attachments)
        .where(eq(attachments.changeRequestId, row.changeRequest.id))
        .orderBy(asc(attachments.createdAt)),
      db
        .select({
          id: auditLogs.id,
          actorType: auditLogs.actorType,
          actorName: auditLogs.actorName,
          action: auditLogs.action,
          note: auditLogs.note,
          createdAt: auditLogs.createdAt,
        })
        .from(auditLogs)
        .where(eq(auditLogs.changeRequestId, row.changeRequest.id))
        .orderBy(asc(auditLogs.createdAt)),
    ]);

    const signedAttachments = await signAttachments(rawAttachments);

    return NextResponse.json({
      project: row.project,
      owner: row.owner,
      scopeItems: baselineScope,
      changeRequest: {
        ...row.changeRequest,
        isExpired,
        attachments: signedAttachments,
        auditLogs: history,
      },
    });
  } catch (err) {
    return serverError(err, 'Failed to load approval request');
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token || token.length < 16) {
      return notFound('Invalid approval link');
    }

    const body = await parseJsonBody(request);
    const parsed = publicApprovalDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid decision payload', formatZodError(parsed.error));
    }

    const [existing] = await db
      .select()
      .from(changeRequests)
      .where(eq(changeRequests.approvalToken, token))
      .limit(1);

    if (!existing) {
      return notFound('This approval link is invalid or has been removed.');
    }

    if (
      existing.decidedAt !== null ||
      existing.status !== 'pending_approval'
    ) {
      return conflict(
        'A decision has already been recorded for this request.'
      );
    }

    if (
      existing.tokenExpiresAt !== null &&
      existing.tokenExpiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: 'This approval link has expired. Please ask for a new link.' },
        { status: 410 }
      );
    }

    const now = new Date();
    const note = parsed.data.note || null;

    // Atomic conditional UPDATE prevents double-submit races over stateless HTTP
    const [locked] = await db
      .update(changeRequests)
      .set({
        status: parsed.data.decision,
        clientDecisionNote: note,
        decidedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(changeRequests.id, existing.id),
          eq(changeRequests.status, 'pending_approval'),
          isNull(changeRequests.decidedAt)
        )
      )
      .returning({
        id: changeRequests.id,
        status: changeRequests.status,
        clientDecisionNote: changeRequests.clientDecisionNote,
        decidedAt: changeRequests.decidedAt,
      });

    if (!locked) {
      return conflict(
        'A decision has already been recorded for this request.'
      );
    }

    const [log] = await db
      .insert(auditLogs)
      .values({
        changeRequestId: existing.id,
        actorType: 'client',
        actorName: parsed.data.clientName,
        action: parsed.data.decision,
        note,
      })
      .returning({
        id: auditLogs.id,
        actorType: auditLogs.actorType,
        actorName: auditLogs.actorName,
        action: auditLogs.action,
        note: auditLogs.note,
        createdAt: auditLogs.createdAt,
      });

    return NextResponse.json({
      decision: locked,
      auditLog: log,
    });
  } catch (err) {
    return serverError(err, 'Failed to record approval decision');
  }
}
