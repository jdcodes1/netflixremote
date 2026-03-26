'use client';

interface MediaControlsProps {
  onMedia: (action: string) => void;
}

export default function MediaControls({ onMedia }: MediaControlsProps) {
  return (
    <div className="flex items-center justify-center gap-3">
      <button onClick={() => onMedia('rewind')} className="remote-btn h-12 w-14">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z" />
        </svg>
      </button>
      <button onClick={() => onMedia('play')} className="remote-btn-accent h-14 w-14 rounded-full">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5v14l11-7z" />
        </svg>
      </button>
      <button onClick={() => onMedia('pause')} className="remote-btn h-12 w-14">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
        </svg>
      </button>
      <button onClick={() => onMedia('fastForward')} className="remote-btn h-12 w-14">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z" />
        </svg>
      </button>
    </div>
  );
}
