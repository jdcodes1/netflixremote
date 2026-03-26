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
      case 'play': await adapter.play(); break;
      case 'pause': await adapter.pause(); break;
      case 'stop': await adapter.stop(); break;
      case 'rewind': await adapter.rewind(); break;
      case 'fastForward': await adapter.fastForward(); break;
      default:
        return NextResponse.json({ error: `Invalid action: ${action}` }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
