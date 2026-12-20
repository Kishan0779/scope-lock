import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import crypto from 'node:crypto';
import { db } from '@/db';
import { auditLogs, changeRequests, projects } from '@/db/schema';
import {
  conflict,
  getOwnedChangeRequest,
  notFound,
  serverError,
  unauthorized,
} from '@/lib/api';
import { getSessionUser } from '@/lib/auth';

const TOKEN_TTL_DAYS = 14;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const { id } = await params;
    const owned = await getOwnedChangeRequest(id, user.id);
    if (!owned) return notFound('Change request not found');

    const { changeRequest: existing, project } = owned;

    if (
      existing.status === 'approved' ||
      existing.status === 'deferred' ||
      existing.decidedAt !== null
    ) {
      return conflict(
        'This change request has already been decided and cannot be re-shared.'
      );
    }

    const token =
      existing.approvalToken && existing.status === 'pending_approval'
        ? existing.approvalToken
        : crypto.randomBytes(32).toString('hex');

    const expiresAt = new Date(
      Date.now() + TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
    );

    const [updated] = await db
      .update(changeRequests)
      .set({
        approvalToken: token,
        tokenExpiresAt: expiresAt,
        status: 'pending_approval',
        updatedAt: new Date(),
      })
      .where(eq(changeRequests.id, existing.id))
      .returning();

    const [log] = await db
      .insert(auditLogs)
      .values({
        changeRequestId: existing.id,
        actorType: 'freelancer',
        actorName: user.name,
        action: 'sent_for_approval',
        note: 'Generated client approval link.',
      })
      .returning();

    await db
      .update(projects)
      .set({ updatedAt: new Date() })
      .where(eq(projects.id, project.id));

    const origin =
      process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const approvalPath = `/approve/${token}`;
    const approvalUrl = `${origin.replace(/\/$/, '')}${approvalPath}`;

    return NextResponse.json({
      approvalToken: token,
      approvalPath,
      approvalUrl,
      tokenExpiresAt: expiresAt,
      changeRequest: updated,
      auditLog: log,
    });
  } catch (err) {
    return serverError(err, 'Failed to generate approval link');
  }
}
