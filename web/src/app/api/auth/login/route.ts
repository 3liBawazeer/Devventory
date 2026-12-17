import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z, ZodError } from 'zod';
import { getDb } from '@/server/db/client';
import { users } from '@/server/db/schema';
import { verifyPassword } from '@/server/auth/password';
import { ensureInitialUser } from '@/server/auth/bootstrap';
import { setSessionCookie } from '@/server/auth/cookie';
import { signSessionToken } from '@/server/auth/session';
import { apiError, extractErrorMessage, HttpError, parseBody } from '@/server/http/route-handler';

const loginSchema = z.object({
  email: z.string().trim().email('البريد الإلكتروني غير صالح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await parseBody(request, loginSchema);
    const normalizedEmail = email.toLowerCase();

    await ensureInitialUser();

    const [user] = await getDb()
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return apiError('البريد الإلكتروني أو كلمة المرور غير صحيحة', 401);
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
    });

    const response = NextResponse.json({
      success: true,
      data: { id: user.id, email: user.email, name: user.name },
    });

    setSessionCookie(response, request, token);
    return response;
  } catch (err) {
    if (err instanceof HttpError) {
      return apiError(err.message, err.status);
    }
    if (err instanceof ZodError) {
      return apiError(err.issues[0]?.message || 'بيانات غير صالحة', 400);
    }
    console.error('[Login Error]', err);
    return apiError(extractErrorMessage(err, 'فشل تسجيل الدخول'), 500);
  }
}
