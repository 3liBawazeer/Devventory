import { getDb } from '@/server/db/client';
import { users } from '@/server/db/schema';
import { hashPassword } from './password';

export function getInitialAdminConfig() {
  return {
    email: (process.env.INITIAL_ADMIN_EMAIL || 'admin@masharee3y.local').trim().toLowerCase(),
    password: process.env.INITIAL_ADMIN_PASSWORD || 'admin123456',
    name: (process.env.INITIAL_ADMIN_NAME || 'المسؤول').trim(),
  };
}

export async function ensureInitialUser() {
  const db = getDb();
  const existing = await db.select({ id: users.id }).from(users).limit(1);
  if (existing.length > 0) return;

  const { email, password, name } = getInitialAdminConfig();
  await db
    .insert(users)
    .values({
      email,
      name,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    })
    .onConflictDoNothing();
}
