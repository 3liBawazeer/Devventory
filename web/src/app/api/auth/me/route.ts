import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/auth/server-session';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ success: true, data: null });
  }
  return NextResponse.json({
    success: true,
    data: { id: session.userId, email: session.email, name: session.name },
  });
}
