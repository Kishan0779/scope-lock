import { NextResponse } from 'next/server';
import {
  badRequest,
  forbidden,
  formatZodError,
  parseJsonBody,
  serverError,
  unauthorized,
} from '@/lib/api';
import { getSessionUser } from '@/lib/auth';
import { buildAvatarStorageKey, createPresignedUploadUrl } from '@/lib/storage';
import { presignAvatarSchema } from '@/lib/validations';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    if (user.isDemo) {
      return forbidden(
        'Sign up for a free account to upload a custom profile picture.'
      );
    }

    const body = await parseJsonBody(request);
    const parsed = presignAvatarSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(
        'Invalid profile picture metadata',
        formatZodError(parsed.error)
      );
    }

    const storageKey = buildAvatarStorageKey(user.id, parsed.data.mimeType);
    const uploadUrl = await createPresignedUploadUrl({
      storageKey,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
    });

    return NextResponse.json({ uploadUrl, storageKey });
  } catch (err) {
    return serverError(err, 'Failed to prepare profile picture upload');
  }
}
