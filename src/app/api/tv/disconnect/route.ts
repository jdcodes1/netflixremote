import { NextResponse } from 'next/server';
import { disconnectTV } from '@/lib/tv-manager';
import { clearConfig } from '@/lib/config';

export async function POST() {
  try {
    await disconnectTV();
    clearConfig();
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
