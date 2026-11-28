import { NextResponse } from 'next/server';
import { listRecentEvents } from '@/lib/store';

export async function GET() {
  return NextResponse.json({ events: listRecentEvents(20) });
}
