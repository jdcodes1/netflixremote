import { NextResponse } from 'next/server';
import { getAdapter } from '@/lib/tv-manager';

export async function POST() {
  try {
    const adapter = getAdapter();
    if (!adapter || !adapter.isConnected()) {
      return NextResponse.json({ error: 'Not connected' }, { status: 400 });
    }
    await adapter.powerOff();
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
