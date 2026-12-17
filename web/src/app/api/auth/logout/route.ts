import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/server/auth/cookie';

export async function POST() {
  const response = NextResponse.json({ success: true, data: null });
  clearSessionCookie(response);
  return response;
}
