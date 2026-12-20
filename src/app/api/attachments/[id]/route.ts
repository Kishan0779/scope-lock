import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { attachments, changeRequests, projects } from '@/db/schema';
import {
  isUuid,
  notFound,
  serverError,
  unauthorized,
} from '@/lib/api';
import { getSessionUser } from '@/lib/auth';
import { deleteStoredObject } from '@/lib/storage';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const { id } = await params;
    if (!isUuid(id)) return notFound('Attachment not found');

    const [owned] = await db
      .select({
        attachment: attachments,
      })
      .from(attachments)
      .innerJoin(
        changeRequests,
        eq(attachments.changeRequestId, changeRequests.id)
      )
      .innerJoin(projects, eq(changeRequests.projectId, projects.id))
      .where(and(eq(attachments.id, id), eq(projects.userId, user.id)))
      .limit(1);

    if (!owned) return notFound('Attachment not found');

    // Best-effort object deletion from Tigris before removing DB record
    try {
      await deleteStoredObject(owned.attachment.storageKey);
    } catch (err) {
      console.warn(
        '[Storage] Could not delete Tigris object:',
        owned.attachment.storageKey,
        err instanceof Error ? err.message : err
      );
    }

    await db
      .delete(attachments)
      .where(eq(attachments.id, owned.attachment.id));

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, 'Failed to delete attachment');
  }
}
