'use client';

interface StatusBarProps {
  connected: boolean;
  tvType: string | null;
  tvIp: string | null;
  onDisconnect: () => void;
}

export default function StatusBar({ connected, tvType, tvIp, onDisconnect }: StatusBarProps) {
  const typeLabels: Record<string, string> = {
    'lg-webos': 'LG webOS',
    samsung: 'Samsung',
    roku: 'Roku',
    'android-tv': 'Android TV',
    'fire-tv': 'Fire TV',
    'apple-tv': 'Apple TV',
    'sony-bravia': 'Sony Bravia',
    vizio: 'Vizio',
  };

  return (
    <div className="flex items-center justify-between px-4 py-3">
      <div className="flex items-center gap-2">
        <div
          className={`h-2.5 w-2.5 rounded-full ${
            connected ? 'bg-green-500' : 'bg-red-500'
          }`}
        />
        <span className="text-sm text-gray-300">
          {connected
            ? `${typeLabels[tvType || ''] || tvType} (${tvIp})`
            : 'Disconnected'}
        </span>
      </div>
      {connected && (
        <button
          onClick={onDisconnect}
          className="text-xs text-gray-500 hover:text-white"
        >
          Disconnect
        </button>
      )}
    </div>
  );
}
