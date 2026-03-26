'use client';

import { useState, useRef, useCallback } from 'react';

interface KeyboardInputProps {
  onSendText: (text: string) => void;
  onDeleteText: (count: number) => void;
  onEnter: () => void;
  onKey: (key: string) => void;
}

export default function KeyboardInput({ onSendText, onDeleteText, onEnter, onKey }: KeyboardInputProps) {
  const [text, setText] = useState('');
  const [lastSentLength, setLastSentLength] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newText = e.target.value;
      const oldLength = text.length;
      setText(newText);

      // Clear existing debounce
      if (debounceRef.current) clearTimeout(debounceRef.current);

      debounceRef.current = setTimeout(() => {
        if (newText.length > lastSentLength) {
          // New characters added — send only the new part
          const newPart = newText.slice(lastSentLength);
          onSendText(newPart);
        } else if (newText.length < lastSentLength) {
          // Characters deleted
          const deleteCount = lastSentLength - newText.length;
          onDeleteText(deleteCount);
        }
        setLastSentLength(newText.length);
      }, 150);
    },
    [text, lastSentLength, onSendText, onDeleteText]
  );

  const handleClear = useCallback(() => {
    if (lastSentLength > 0) {
      onDeleteText(lastSentLength);
    }
    setText('');
    setLastSentLength(0);
    inputRef.current?.focus();
  }, [lastSentLength, onDeleteText]);

  const handleEnter = useCallback(() => {
    onEnter();
  }, [onEnter]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleEnter();
      }
    },
    [handleEnter]
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="text-center text-sm text-gray-400">
        Type to search on your TV
      </div>

      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Start typing..."
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className="w-full rounded-xl bg-netflix-card p-4 pr-10 text-lg text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-netflix-red"
        />
        {text && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleClear}
          className="remote-btn flex-1 h-12 text-sm font-medium"
        >
          Clear All
        </button>
        <button
          onClick={handleEnter}
          className="remote-btn-accent flex-1 h-12 text-sm font-medium"
        >
          Enter
        </button>
      </div>

      <div className="flex gap-2">
        <button onClick={() => onKey('BACK')} className="remote-btn flex-1 h-12 text-sm font-medium">
          BACK
        </button>
        <button onClick={() => onKey('HOME')} className="remote-btn flex-1 h-12 text-sm font-medium">
          HOME
        </button>
      </div>
    </div>
  );
}
