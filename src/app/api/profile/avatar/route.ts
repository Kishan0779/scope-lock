import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import {
  badRequest,
  forbidden,
  formatZodError,
  parseJsonBody,
  serverError,
  unauthorized,
} from '@/lib/api';
import { getSessionUser } from '@/lib/auth';
import {
  createPresignedDownloadUrl,
  deleteStoredObject,
} from '@/lib/storage';
import { confirmAvatarSchema } from '@/lib/validations';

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
    const parsed = confirmAvatarSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(
        'Invalid avatar confirmation',
        formatZodError(parsed.error)
      );
    }

    const expectedPrefix = `avatars/${user.id}/`;
    if (
      !parsed.data.storageKey.startsWith(expectedPrefix) ||
      parsed.data.storageKey.includes('..')
    ) {
      return badRequest('Invalid storage key for this user.');
    }

    // Best-effort cleanup of previous avatar in Tigris
    if (user.avatarKey && user.avatarKey !== parsed.data.storageKey) {
      try {
        await deleteStoredObject(user.avatarKey);
      } catch {
        // Non-blocking
      }
    }

    await db
      .update(users)
      .set({ avatarKey: parsed.data.storageKey })
      .where(eq(users.id, user.id));

    let avatarUrl: string | null = null;
    try {
      avatarUrl = await createPresignedDownloadUrl(parsed.data.storageKey);
    } catch {
      avatarUrl = null;
    }

    return NextResponse.json({
      avatarKey: parsed.data.storageKey,
      avatarUrl,
    });
  } catch (err) {
    return serverError(err, 'Failed to save profile picture');
  }
}

export async function DELETE() {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    if (user.avatarKey) {
      try {
        await deleteStoredObject(user.avatarKey);
      } catch {
        // Non-blocking
      }
    }

    await db
      .update(users)
      .set({ avatarKey: null })
      .where(eq(users.id, user.id));

    return NextResponse.json({ ok: true, avatarUrl: null });
  } catch (err) {
    return serverError(err, 'Failed to remove profile picture');
  }
}
