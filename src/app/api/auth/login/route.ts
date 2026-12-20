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
import { isDemoEmail, setSessionCookie, verifyPassword } from '@/lib/auth';
import { loginSchema } from '@/lib/validations';

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid credentials payload', formatZodError(parsed.error));
    }

    const email = parsed.data.email.toLowerCase();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      return unauthorized('Invalid email or password.');
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return unauthorized('Invalid email or password.');
    }

    const isDemo = isDemoEmail(user.email);
    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      isDemo,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        businessName: user.businessName,
        createdAt: user.createdAt,
        isDemo,
      },
    });
  } catch (err) {
    return serverError(err, 'Failed to sign in');
  }
}
