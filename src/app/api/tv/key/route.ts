import { NextResponse } from 'next/server';
import { getAdapter } from '@/lib/tv-manager';
import { RemoteKey } from '@/lib/adapters/types';

const VALID_KEYS: RemoteKey[] = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'ENTER', 'BACK', 'HOME', 'MENU', 'EXIT'];

export async function POST(request: Request) {
  try {
    const { key } = await request.json();
    if (!VALID_KEYS.includes(key)) {
      return NextResponse.json({ error: `Invalid key: ${key}` }, { status: 400 });
    }
    const adapter = getAdapter();
    if (!adapter || !adapter.isConnected()) {
      return NextResponse.json({ error: 'Not connected' }, { status: 400 });
    }
    await adapter.sendKey(key);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
