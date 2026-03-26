'use client';

interface QuickActionsProps {
  onLaunch: (appId: string) => void;
  onPower: () => void;
  onVolume: (action: string) => void;
}

export default function QuickActions({ onLaunch, onPower, onVolume }: QuickActionsProps) {
  return (
    <div className="flex items-center justify-center gap-3">
      <button onClick={() => onVolume('mute')} className="remote-btn h-12 w-14 text-xs">
        MUTE
      </button>
      <button
        onClick={() => onLaunch('netflix')}
        className="remote-btn h-12 flex-1 max-w-[120px] bg-netflix-red font-bold text-sm hover:bg-red-700"
      >
        NETFLIX
      </button>
      <button
        onClick={onPower}
        className="remote-btn h-12 w-14 text-red-500 hover:bg-red-900/30"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
          <line x1="12" y1="2" x2="12" y2="12" />
        </svg>
      </button>
    </div>
  );
}
