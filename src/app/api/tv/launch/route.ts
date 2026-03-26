import { NextResponse } from 'next/server';
import { getAdapter } from '@/lib/tv-manager';

export async function POST(request: Request) {
  try {
    const { appId } = await request.json();
    const adapter = getAdapter();
    if (!adapter || !adapter.isConnected()) {
      return NextResponse.json({ error: 'Not connected' }, { status: 400 });
    }
    await adapter.launchApp(appId || 'netflix');
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
