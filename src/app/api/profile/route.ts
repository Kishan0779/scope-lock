import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import {
  badRequest,
  formatZodError,
  parseJsonBody,
  serverError,
  unauthorized,
} from '@/lib/api';
import { getSessionUser, setSessionCookie } from '@/lib/auth';
import { updateProfileSchema } from '@/lib/validations';

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const body = await parseJsonBody(request);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid profile data', formatZodError(parsed.error));
    }

    const [updated] = await db
      .update(users)
      .set({
        name: parsed.data.name,
        businessName: parsed.data.businessName || null,
      })
      .where(eq(users.id, user.id))
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        businessName: users.businessName,
        avatarKey: users.avatarKey,
        createdAt: users.createdAt,
      });

    await setSessionCookie({
      userId: updated.id,
      email: updated.email,
      name: updated.name,
      isDemo: user.isDemo,
    });

    return NextResponse.json({
      user: {
        ...updated,
        avatarUrl: user.avatarUrl,
        isDemo: user.isDemo,
      },
    });
  } catch (err) {
    return serverError(err, 'Failed to update profile');
  }
}
