import { NextResponse } from 'next/server';
import { getPlatformStats } from '@/lib/store';

export async function GET() {
  return NextResponse.json(getPlatformStats());
}
