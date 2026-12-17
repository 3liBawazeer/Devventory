import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { getDb } from '@/server/db/client';

export async function GET() {
  try {
    await getDb().execute(sql`select 1`);
    return NextResponse.json({ success: true, data: { database: 'connected' } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database connection error';
    return NextResponse.json({ success: false, error: message }, { status: 503 });
  }
}
