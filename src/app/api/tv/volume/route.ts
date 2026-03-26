import { NextResponse } from 'next/server';
import { getAdapter } from '@/lib/tv-manager';

export async function POST(request: Request) {
  try {
    const { action } = await request.json();
    const adapter = getAdapter();
    if (!adapter || !adapter.isConnected()) {
      return NextResponse.json({ error: 'Not connected' }, { status: 400 });
    }

    switch (action) {
      case 'up': await adapter.volumeUp(); break;
      case 'down': await adapter.volumeDown(); break;
      case 'mute': await adapter.mute(); break;
      default:
        return NextResponse.json({ error: `Invalid action: ${action}` }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
