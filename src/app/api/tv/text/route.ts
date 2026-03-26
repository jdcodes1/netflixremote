import { NextResponse } from 'next/server';
import { getAdapter } from '@/lib/tv-manager';

export async function POST(request: Request) {
  try {
    const { text, action } = await request.json();
    const adapter = getAdapter();
    if (!adapter || !adapter.isConnected()) {
      return NextResponse.json({ error: 'Not connected' }, { status: 400 });
    }

    switch (action) {
      case 'insert':
        if (typeof text !== 'string') {
          return NextResponse.json({ error: 'text is required' }, { status: 400 });
        }
        await adapter.sendText(text);
        break;
      case 'delete':
        await adapter.deleteText(text?.count ?? 1);
        break;
      case 'enter':
        await adapter.sendEnter();
        break;
      default:
        // Default: insert text
        if (typeof text !== 'string') {
          return NextResponse.json({ error: 'text is required' }, { status: 400 });
        }
        await adapter.sendText(text);
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
