import { NextResponse } from 'next/server';
import { and, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/server/db/client';
import { users } from '@/server/db/schema';
import { hashPassword, verifyPassword } from '@/server/auth/password';
import { setSessionCookie } from '@/server/auth/cookie';
import { signSessionToken } from '@/server/auth/session';
import { HttpError, parseBody, withAuth } from '@/server/http/route-handler';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'كلمة المرور الحالية مطلوبة'),
    newPassword: z
      .string()
      .min(6, 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل')
      .optional()
      .or(z.literal('')),
    confirmPassword: z.string().optional().or(z.literal('')),
    name: z.string().trim().min(1).max(100).optional(),
    email: z.string().email('البريد الإلكتروني غير صالح').optional(),
  })
  .refine(
    (data) => {
      if (data.newPassword && data.newPassword.length > 0) {
        return data.newPassword === data.confirmPassword;
      }
      return true;
    },
    { message: 'تأكيد كلمة المرور غير مطابق', path: ['confirmPassword'] }
  );

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, changePasswordSchema);
  const db = getDb();

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) {
    throw new HttpError('المستخدم غير موجود', 404);
  }

  if (!verifyPassword(input.currentPassword, user.passwordHash)) {
    throw new HttpError('كلمة المرور الحالية غير صحيحة', 400);
  }

  const nextEmail = input.email ? input.email.trim().toLowerCase() : user.email;
  const nextName = input.name ? input.name.trim() : user.name;

  if (nextEmail !== user.email) {
    const [duplicate] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, nextEmail), ne(users.id, userId)))
      .limit(1);
    if (duplicate) {
      throw new HttpError('هذا البريد الإلكتروني مستخدم بالفعل', 409);
    }
  }

  const updateFields: Partial<typeof users.$inferInsert> = {
    email: nextEmail,
    name: nextName,
  };

  if (input.newPassword && input.newPassword.length > 0) {
    updateFields.passwordHash = hashPassword(input.newPassword);
  } else if (nextEmail === user.email && nextName === user.name) {
    throw new HttpError('أدخل كلمة المرور الجديدة أو عدّل بيانات الحساب', 400);
  }

  const [updated] = await db
    .update(users)
    .set(updateFields)
    .where(eq(users.id, userId))
    .returning();

  const token = await signSessionToken({
    userId: updated.id,
    email: updated.email,
    name: updated.name,
  });

  const response = NextResponse.json({
    success: true,
    data: { id: updated.id, email: updated.email, name: updated.name },
  });

  setSessionCookie(response, request, token);

  return response;
});
