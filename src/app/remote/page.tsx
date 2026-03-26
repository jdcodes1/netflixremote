'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import RemotePad from '@/components/RemotePad';
import MediaControls from '@/components/MediaControls';
import VolumeControl from '@/components/VolumeControl';
import KeyboardInput from '@/components/KeyboardInput';
import QuickActions from '@/components/QuickActions';
import StatusBar from '@/components/StatusBar';

type Mode = 'remote' | 'keyboard';

async function apiPost(path: string, body: any = {}) {
  try {
    const res = await fetch(`/api/tv${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json();
  } catch {
    return { error: 'Request failed' };
  }
}

export default function RemotePage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('remote');
  const [connected, setConnected] = useState(false);
  const [tvType, setTvType] = useState<string | null>(null);
  const [tvIp, setTvIp] = useState<string | null>(null);

  // Poll connection status
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/tv/status');
        const data = await res.json();
        setConnected(data.connected);
        setTvType(data.type);
        setTvIp(data.ip);

        if (!data.connected && !data.hasConfig) {
          router.replace('/setup');
        }
      } catch {}
    };

    checkStatus();
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, [router]);

  const handleKey = useCallback((key: string) => {
    apiPost('/key', { key });
  }, []);

  const handleMedia = useCallback((action: string) => {
    apiPost('/media', { action });
  }, []);

  const handleVolume = useCallback((action: string) => {
    apiPost('/volume', { action });
  }, []);

  const handleSendText = useCallback((text: string) => {
    apiPost('/text', { text, action: 'insert' });
  }, []);

  const handleDeleteText = useCallback((count: number) => {
    apiPost('/text', { text: { count }, action: 'delete' });
  }, []);

  const handleEnter = useCallback(() => {
    apiPost('/text', { action: 'enter' });
  }, []);

  const handleLaunch = useCallback((appId: string) => {
    apiPost('/launch', { appId });
  }, []);

  const handlePower = useCallback(() => {
    apiPost('/power');
  }, []);

  const handleDisconnect = useCallback(async () => {
    await fetch('/api/tv/disconnect', { method: 'POST' });
    router.replace('/setup');
  }, [router]);

  // Handle physical keyboard shortcuts
  useEffect(() => {
    if (mode !== 'remote') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture if user is in an input field
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const keyMap: Record<string, string> = {
        ArrowUp: 'UP',
        ArrowDown: 'DOWN',
        ArrowLeft: 'LEFT',
        ArrowRight: 'RIGHT',
        Enter: 'ENTER',
        Backspace: 'BACK',
        Escape: 'HOME',
      };

      const mappedKey = keyMap[e.key];
      if (mappedKey) {
        e.preventDefault();
        handleKey(mappedKey);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, handleKey]);

  return (
    <div className="flex min-h-screen flex-col">
      <StatusBar
        connected={connected}
        tvType={tvType}
        tvIp={tvIp}
        onDisconnect={handleDisconnect}
      />

      {/* Mode Tabs */}
      <div className="flex border-b border-gray-800">
        <button
          onClick={() => setMode('remote')}
          className={`flex-1 py-3 text-center text-sm font-medium transition-colors ${
            mode === 'remote'
              ? 'border-b-2 border-netflix-red text-white'
              : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          Remote
        </button>
        <button
          onClick={() => setMode('keyboard')}
          className={`flex-1 py-3 text-center text-sm font-medium transition-colors ${
            mode === 'keyboard'
              ? 'border-b-2 border-netflix-red text-white'
              : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          Keyboard
        </button>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-6">
        {!connected && (
          <div className="rounded-xl bg-yellow-900/20 p-4 text-center text-sm text-yellow-500">
            Not connected to TV. <button onClick={() => router.push('/setup')} className="underline">Reconnect</button>
          </div>
        )}

        {mode === 'remote' ? (
          <>
            <RemotePad onKey={handleKey} />
            <div className="w-full max-w-[260px]">
              <MediaControls onMedia={handleMedia} />
            </div>
            <div className="w-full max-w-[260px]">
              <VolumeControl onVolume={handleVolume} />
            </div>
            <div className="w-full max-w-[260px]">
              <QuickActions onLaunch={handleLaunch} onPower={handlePower} onVolume={handleVolume} />
            </div>
          </>
        ) : (
          <div className="w-full max-w-md">
            <KeyboardInput
              onSendText={handleSendText}
              onDeleteText={handleDeleteText}
              onEnter={handleEnter}
              onKey={handleKey}
            />
          </div>
        )}
      </div>
    </div>
  );
}
