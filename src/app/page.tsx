'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/tv/status')
      .then((r) => r.json())
      .then((data) => {
        if (data.connected) {
          router.replace('/remote');
        } else if (data.hasConfig) {
          // Try auto-reconnect
          fetch('/api/tv/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data.config),
          })
            .then((r) => r.json())
            .then((res) => {
              if (res.success) {
                router.replace('/remote');
              } else {
                router.replace('/setup');
              }
            })
            .catch(() => router.replace('/setup'));
        } else {
          router.replace('/setup');
        }
      })
      .catch(() => router.replace('/setup'))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      {loading && (
        <div className="text-center">
          <div className="mb-4 text-4xl font-bold text-netflix-red">NETFLIX REMOTE</div>
          <div className="text-gray-400">Connecting...</div>
        </div>
      )}
    </div>
  );
}
