import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import {
  badRequest,
  conflict,
  formatZodError,
  parseJsonBody,
  serverError,
} from '@/lib/api';
import { hashPassword, isDemoEmail, setSessionCookie } from '@/lib/auth';
import { registerSchema } from '@/lib/validations';

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid registration data', formatZodError(parsed.error));
    }

    const email = parsed.data.email.toLowerCase();
    if (isDemoEmail(email)) {
      return conflict('This email address is reserved for the live demo.');
    }

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      return conflict('An account with this email already exists.');
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const [created] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        name: parsed.data.name,
        businessName: parsed.data.businessName || null,
      })
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        businessName: users.businessName,
        createdAt: users.createdAt,
      });

    await setSessionCookie({
      userId: created.id,
      email: created.email,
      name: created.name,
      isDemo: false,
    });

    return NextResponse.json(
      { user: { ...created, isDemo: false } },
      { status: 201 }
    );
  } catch (err) {
    return serverError(err, 'Failed to create account');
  }
}
