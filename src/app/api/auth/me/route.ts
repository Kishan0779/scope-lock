import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { serverError, unauthorized } from '@/lib/api';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }
    return NextResponse.json({ user });
  } catch (err) {
    return serverError(err, 'Failed to load current user');
  }
}
