import { NextResponse } from 'next/server';
import { loadConfig, saveConfig, clearConfig } from '@/lib/config';

export async function GET() {
  const config = loadConfig();
  return NextResponse.json({ config });
}

export async function PUT(request: Request) {
  try {
    const config = await request.json();
    saveConfig(config);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  clearConfig();
  return NextResponse.json({ success: true });
}
