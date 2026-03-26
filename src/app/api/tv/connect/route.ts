import { NextResponse } from 'next/server';
import { connectTV } from '@/lib/tv-manager';

export async function POST(request: Request) {
  try {
    const { type, ip, credentials } = await request.json();
    if (!type || !ip) {
      return NextResponse.json({ error: 'type and ip are required' }, { status: 400 });
    }
    await connectTV(type, ip, credentials);
    return NextResponse.json({ success: true, message: 'Connected' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
