'use client';

import { useCallback } from 'react';

interface RemotePadProps {
  onKey: (key: string) => void;
}

export default function RemotePad({ onKey }: RemotePadProps) {
  const vibrate = useCallback(() => {
    if (navigator.vibrate) navigator.vibrate(20);
  }, []);

  const press = useCallback(
    (key: string) => {
      vibrate();
      onKey(key);
    },
    [onKey, vibrate]
  );

  return (
    <div className="flex flex-col items-center gap-3">
      {/* D-Pad */}
      <div className="grid grid-cols-3 gap-2" style={{ width: '200px' }}>
        <div /> {/* empty top-left */}
        <button onClick={() => press('UP')} className="remote-btn h-16">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>
        <div /> {/* empty top-right */}

        <button onClick={() => press('LEFT')} className="remote-btn h-16">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <button onClick={() => press('ENTER')} className="remote-btn-accent h-16 font-bold text-sm">
          OK
        </button>
        <button onClick={() => press('RIGHT')} className="remote-btn h-16">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        <div /> {/* empty bottom-left */}
        <button onClick={() => press('DOWN')} className="remote-btn h-16">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        <div /> {/* empty bottom-right */}
      </div>

      {/* Back / Home */}
      <div className="flex w-full max-w-[200px] gap-2">
        <button onClick={() => press('BACK')} className="remote-btn flex-1 h-12 text-sm font-medium">
          BACK
        </button>
        <button onClick={() => press('HOME')} className="remote-btn flex-1 h-12 text-sm font-medium">
          HOME
        </button>
      </div>
    </div>
  );
}
