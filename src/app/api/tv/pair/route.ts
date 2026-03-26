import { NextResponse } from 'next/server';
import { getAdapter } from '@/lib/tv-manager';

export async function POST() {
  try {
    const adapter = getAdapter();
    if (!adapter) {
      return NextResponse.json({ error: 'Not connected to any TV' }, { status: 400 });
    }
    const result = await adapter.pair();
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
