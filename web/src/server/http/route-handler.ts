import { NextRequest, NextResponse } from 'next/server';
import { ZodError, ZodType } from 'zod';
import { getCurrentSession } from '@/server/auth/server-session';
import type { SessionPayload } from '@/server/auth/session';

export interface AuthContext {
  session: SessionPayload;
  userId: number;
  request: NextRequest;
}

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function apiError(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function parseBody<T>(request: NextRequest, schema?: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new HttpError('بيانات JSON غير صالحة', 400);
  }
  if (!schema) return raw as T;
  return schema.parse(raw);
}

export class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function parsePositiveInt(value: string | undefined, label = 'المعرف'): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new HttpError(`${label} غير صالح`, 400);
  }
  return n;
}

export function parseOptionalInt(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

export function extractErrorMessage(err: unknown, fallback = 'حدث خطأ غير متوقع'): string {
  if (err instanceof ZodError) {
    return err.issues[0]?.message || 'بيانات غير صالحة';
  }
  if (!(err instanceof Error)) return fallback;

  const cause = (err as { cause?: unknown }).cause;
  const pgErr = (cause && typeof cause === 'object' ? cause : err) as {
    code?: string;
    message?: string;
  };

  if (pgErr.code === '28P01') {
    return 'فشل الاتصال بقاعدة البيانات: اسم المستخدم أو كلمة المرور في DATABASE_URL غير صحيحة';
  }
  if (pgErr.code === '3D000') {
    return 'قاعدة البيانات المحددة في DATABASE_URL غير موجودة — أنشئ القاعدة أولاً ثم شغّل npm run db:push';
  }
  if (pgErr.code === '42P01') {
    return 'جداول قاعدة البيانات غير منشأة بعد — شغّل الأمر npm run db:push';
  }
  if (pgErr.code === 'ECONNREFUSED') {
    return 'تعذر الاتصال بخادم PostgreSQL — تأكد من تشغيل الخدمة ومنفذ DATABASE_URL';
  }

  return pgErr.message || err.message || fallback;
}

export function withAuth<TParams = Record<string, string>>(
  handler: (ctx: AuthContext, params: TParams) => Promise<NextResponse | unknown>
) {
  return async (
    request: NextRequest,
    context?: { params: Promise<TParams> }
  ): Promise<NextResponse> => {
    try {
      const session = await getCurrentSession();
      if (!session) {
        return apiError('غير مصرح — يرجى تسجيل الدخول', 401);
      }
      const params = context?.params ? await context.params : ({} as TParams);
      const result = await handler({ session, userId: session.userId, request }, params);
      if (result instanceof NextResponse) {
        return result;
      }
      return apiSuccess(result);
    } catch (err) {
      if (err instanceof HttpError) {
        return apiError(err.message, err.status);
      }
      if (err instanceof ZodError) {
        return apiError(err.issues[0]?.message || 'بيانات غير صالحة', 400);
      }
      console.error('[API Error]', err);
      return apiError(extractErrorMessage(err), 500);
    }
  };
}
