import { TVAdapter, TVType } from './adapters/types';
import { createAdapter } from './adapters';
import { loadConfig, saveConfig } from './config';

// Singleton TV connection manager
let currentAdapter: TVAdapter | null = null;
let currentType: TVType | null = null;
let currentIp: string | null = null;

export function getAdapter(): TVAdapter | null {
  return currentAdapter;
}

export function getConnectionStatus(): {
  connected: boolean;
  type: TVType | null;
  ip: string | null;
} {
  return {
    connected: currentAdapter?.isConnected() ?? false,
    type: currentType,
    ip: currentIp,
  };
}

export async function connectTV(
  type: TVType,
  ip: string,
  credentials?: Record<string, string>
): Promise<void> {
  // Disconnect existing connection
  if (currentAdapter) {
    await currentAdapter.disconnect();
  }

  const adapter = createAdapter(type);
  await adapter.connect(ip, credentials);

  currentAdapter = adapter;
  currentType = type;
  currentIp = ip;

  // Save config for auto-reconnect
  saveConfig({ type, ip, credentials, name: type });
}

export async function disconnectTV(): Promise<void> {
  if (currentAdapter) {
    await currentAdapter.disconnect();
    currentAdapter = null;
    currentType = null;
    currentIp = null;
  }
}

export async function autoConnect(): Promise<boolean> {
  const config = loadConfig();
  if (!config) return false;

  try {
    await connectTV(config.type, config.ip, config.credentials);
    return true;
  } catch {
    return false;
  }
}
