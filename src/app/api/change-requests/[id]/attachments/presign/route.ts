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
import { getSessionUser } from '@/lib/auth';
import { buildStorageKey, createPresignedUploadUrl } from '@/lib/storage';
import {
  MAX_ATTACHMENTS_PER_REQUEST,
  presignAttachmentSchema,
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
    const parsed = presignAttachmentSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid attachment metadata', formatZodError(parsed.error));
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

    const storageKey = buildStorageKey(owned.project.id, parsed.data.mimeType);
    const uploadUrl = await createPresignedUploadUrl({
      storageKey,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
    });

    return NextResponse.json({
      uploadUrl,
      storageKey,
    });
  } catch (err) {
    return serverError(err, 'Failed to prepare file upload');
  }
}
