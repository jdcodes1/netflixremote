import { NextResponse } from 'next/server';
import { discoverTVs } from '@/lib/discovery';

export async function GET() {
  try {
    const tvs = await discoverTVs(5000);
    return NextResponse.json({ tvs });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
