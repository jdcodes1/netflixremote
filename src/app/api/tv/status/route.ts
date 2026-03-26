import { NextResponse } from 'next/server';
import { getConnectionStatus } from '@/lib/tv-manager';
import { loadConfig } from '@/lib/config';

export async function GET() {
  const status = getConnectionStatus();
  const config = loadConfig();
  return NextResponse.json({
    ...status,
    hasConfig: !!config,
    config: config ? { type: config.type, ip: config.ip, name: config.name } : null,
  });
}
