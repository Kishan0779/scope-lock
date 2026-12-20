import { NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { attachments } from '@/db/schema';
import {
  badRequest,
  conflict,
  forbidden,
  formatZodError,
  getOwnedChangeRequest,
  notFound,
  parseJsonBody,
  serverError,
  unauthorized,
} from '@/lib/api';
import { signAttachments } from '@/lib/attachments';
import { getSessionUser } from '@/lib/auth';
import {
  confirmAttachmentSchema,
  MAX_ATTACHMENTS_PER_REQUEST,
} from '@/lib/validations';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    if (user.isDemo) {
      return forbidden('Sign up for a free account to upload custom files.');
    }

    const { id } = await params;
    const owned = await getOwnedChangeRequest(id, user.id);
    if (!owned) return notFound('Change request not found');

    const body = await parseJsonBody(request);
    const parsed = confirmAttachmentSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid attachment confirmation', formatZodError(parsed.error));
    }

    const expectedPrefix = `projects/${owned.project.id}/`;
    if (
      !parsed.data.storageKey.startsWith(expectedPrefix) ||
      parsed.data.storageKey.includes('..')
    ) {
      return badRequest('Invalid storage key for this project.');
    }

    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(attachments)
      .where(eq(attachments.changeRequestId, owned.changeRequest.id));

    if ((countRow?.count ?? 0) >= MAX_ATTACHMENTS_PER_REQUEST) {
      return conflict(
        `Maximum of ${MAX_ATTACHMENTS_PER_REQUEST} proof attachments per change request.`
      );
    }

    const [created] = await db
      .insert(attachments)
      .values({
        changeRequestId: owned.changeRequest.id,
        storageKey: parsed.data.storageKey,
        fileName: parsed.data.fileName,
        mimeType: parsed.data.mimeType,
        sizeBytes: parsed.data.sizeBytes,
      })
      .returning();

    const [signed] = await signAttachments([created]);

    return NextResponse.json({ attachment: signed }, { status: 201 });
  } catch (err) {
    return serverError(err, 'Failed to save attachment');
  }
}
