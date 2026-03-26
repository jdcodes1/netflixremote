'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const TV_BRANDS = [
  { type: 'lg-webos', name: 'LG (webOS)', supported: true, description: 'Full support' },
  { type: 'samsung', name: 'Samsung', supported: true, description: 'Full support' },
  { type: 'roku', name: 'Roku', supported: true, description: 'Full support' },
  { type: 'android-tv', name: 'Android TV / Google TV', supported: false, description: 'Coming soon' },
  { type: 'fire-tv', name: 'Amazon Fire TV', supported: false, description: 'Coming soon' },
  { type: 'apple-tv', name: 'Apple TV', supported: false, description: 'Coming soon' },
  { type: 'sony-bravia', name: 'Sony Bravia', supported: false, description: 'Coming soon' },
  { type: 'vizio', name: 'Vizio', supported: false, description: 'Coming soon' },
];

type Step = 'select-tv' | 'enter-ip' | 'connecting' | 'pairing';

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('select-tv');
  const [selectedType, setSelectedType] = useState('');
  const [ip, setIp] = useState('');
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [discovered, setDiscovered] = useState<any[]>([]);
  const [pairMessage, setPairMessage] = useState('');

  const handleScan = async () => {
    setScanning(true);
    setError('');
    try {
      const res = await fetch('/api/tv/discover');
      const data = await res.json();
      setDiscovered(data.tvs || []);
      if (data.tvs?.length === 0) {
        setError('No TVs found. Make sure your TV is on and connected to the same WiFi.');
      }
    } catch {
      setError('Network scan failed');
    } finally {
      setScanning(false);
    }
  };

  const handleConnect = async () => {
    if (!ip.trim()) {
      setError('Please enter your TV\'s IP address');
      return;
    }
    setStep('connecting');
    setError('');

    try {
      const res = await fetch('/api/tv/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: selectedType, ip: ip.trim() }),
      });
      const data = await res.json();

      if (data.success) {
        // Check if pairing is needed
        const pairRes = await fetch('/api/tv/pair', { method: 'POST' });
        const pairData = await pairRes.json();

        if (pairData.status === 'pending') {
          setStep('pairing');
          setPairMessage(pairData.message);
          // Poll for completion
          pollPairing();
        } else {
          router.replace('/remote');
        }
      } else {
        setError(data.error || 'Connection failed');
        setStep('enter-ip');
      }
    } catch (err: any) {
      setError(err.message || 'Connection failed');
      setStep('enter-ip');
    }
  };

  const pollPairing = async () => {
    // Wait a bit then check if pairing completed
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const res = await fetch('/api/tv/status');
        const data = await res.json();
        if (data.connected) {
          router.replace('/remote');
          return;
        }
      } catch {}
    }
    setError('Pairing timed out. Please try again.');
    setStep('enter-ip');
  };

  return (
    <div className="flex min-h-screen flex-col items-center px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-netflix-red">NETFLIX REMOTE</h1>
        <p className="mt-2 text-gray-400">Connect to your TV</p>
      </div>

      <div className="w-full max-w-md">
        {/* Step 1: Select TV Type */}
        {step === 'select-tv' && (
          <div>
            <h2 className="mb-4 text-lg font-semibold">Select your TV</h2>
            <div className="space-y-2">
              {TV_BRANDS.map((brand) => (
                <button
                  key={brand.type}
                  onClick={() => {
                    if (brand.supported) {
                      setSelectedType(brand.type);
                      setStep('enter-ip');
                    }
                  }}
                  disabled={!brand.supported}
                  className={`w-full rounded-xl p-4 text-left transition-all ${
                    brand.supported
                      ? 'bg-netflix-card hover:bg-netflix-hover active:scale-[0.98]'
                      : 'bg-netflix-card/50 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="font-medium">{brand.name}</div>
                  <div className="text-sm text-gray-400">{brand.description}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Enter IP */}
        {step === 'enter-ip' && (
          <div>
            <button
              onClick={() => { setStep('select-tv'); setError(''); }}
              className="mb-4 text-gray-400 hover:text-white"
            >
              &larr; Back
            </button>

            <h2 className="mb-4 text-lg font-semibold">
              Connect to {TV_BRANDS.find((b) => b.type === selectedType)?.name}
            </h2>

            {/* Auto-discover */}
            <button
              onClick={handleScan}
              disabled={scanning}
              className="mb-4 w-full rounded-xl bg-netflix-card p-4 text-center hover:bg-netflix-hover active:scale-[0.98] transition-all"
            >
              {scanning ? 'Scanning network...' : 'Scan for TVs on your network'}
            </button>

            {discovered.length > 0 && (
              <div className="mb-4 space-y-2">
                {discovered.map((tv: any, i: number) => (
                  <button
                    key={i}
                    onClick={() => {
                      setIp(tv.ip);
                      setSelectedType(tv.type);
                    }}
                    className="w-full rounded-lg bg-netflix-card/70 p-3 text-left hover:bg-netflix-hover"
                  >
                    <div className="font-medium">{tv.name}</div>
                    <div className="text-sm text-gray-400">{tv.ip}</div>
                  </button>
                ))}
              </div>
            )}

            <div className="mb-2 text-sm text-gray-400">Or enter IP address manually:</div>
            <input
              type="text"
              value={ip}
              onChange={(e) => setIp(e.target.value)}
              placeholder="192.168.1.xxx"
              className="mb-4 w-full rounded-xl bg-netflix-card p-4 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-netflix-red"
              onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
            />

            {error && (
              <div className="mb-4 rounded-lg bg-red-900/30 p-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <button
              onClick={handleConnect}
              className="w-full rounded-xl bg-netflix-red p-4 font-semibold text-white hover:bg-red-700 active:scale-[0.98] transition-all"
            >
              Connect
            </button>

            <div className="mt-4 text-center text-xs text-gray-500">
              Find your TV&apos;s IP in Settings &gt; Network &gt; WiFi &gt; Advanced
            </div>
          </div>
        )}

        {/* Step 3: Connecting */}
        {step === 'connecting' && (
          <div className="text-center">
            <div className="mb-4 text-xl">Connecting...</div>
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-netflix-red border-t-transparent" />
          </div>
        )}

        {/* Step 4: Pairing */}
        {step === 'pairing' && (
          <div className="text-center">
            <div className="mb-4 text-xl">Pairing Required</div>
            <div className="mb-4 rounded-xl bg-netflix-card p-6">
              <div className="mb-2 text-4xl">📺</div>
              <p className="text-gray-300">{pairMessage || 'Please accept the connection on your TV screen'}</p>
            </div>
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-netflix-red border-t-transparent" />
            <p className="mt-4 text-sm text-gray-400">Waiting for TV approval...</p>
          </div>
        )}
      </div>
    </div>
  );
}
