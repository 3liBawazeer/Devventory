import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { users } from '@/server/db/schema';
import { SESSION_COOKIE_NAME, SessionPayload, verifySessionToken } from './session';

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  try {
    const [user] = await getDb()
      .select({ id: users.id, email: users.email, name: users.name })
      .from(users)
      .where(eq(users.id, payload.userId))
      .limit(1);
    if (!user) return null;
    return {
      ...payload,
      email: user.email,
      name: user.name,
    };
  } catch {
    return null;
  }
}
