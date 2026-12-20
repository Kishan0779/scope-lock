import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import crypto from 'node:crypto';
import { db } from '@/db';
import { users } from '@/db/schema';
import { serverError } from '@/lib/api';
import { DEMO_USER_EMAIL, hashPassword, setSessionCookie } from '@/lib/auth';

export async function POST() {
  try {
    let [demoUser] = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        businessName: users.businessName,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.email, DEMO_USER_EMAIL))
      .limit(1);

    // Ensure 1-click demo login works even before running the Day 5 seed script
    if (!demoUser) {
      const randomPassword = crypto.randomBytes(24).toString('hex');
      const passwordHash = await hashPassword(randomPassword);
      [demoUser] = await db
        .insert(users)
        .values({
          email: DEMO_USER_EMAIL,
          passwordHash,
          name: 'Alex Rivera',
          businessName: 'Northstar Studio',
        })
        .returning({
          id: users.id,
          email: users.email,
          name: users.name,
          businessName: users.businessName,
          createdAt: users.createdAt,
        });
    }

    await setSessionCookie({
      userId: demoUser.id,
      email: demoUser.email,
      name: demoUser.name,
      isDemo: true,
    });

    return NextResponse.json({
      user: { ...demoUser, isDemo: true },
    });
  } catch (err) {
    return serverError(err, 'Failed to start demo session');
  }
}
