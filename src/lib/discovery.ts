import { DiscoveredTV } from './adapters/types';

export async function discoverTVs(timeoutMs: number = 5000): Promise<DiscoveredTV[]> {
  const devices: DiscoveredTV[] = [];

  try {
    const { Client } = require('node-ssdp');
    const client = new Client();

    const seen = new Set<string>();

    const addDevice = (headers: any, rinfo: any, type: DiscoveredTV['type'], name: string) => {
      const ip = rinfo.address;
      if (seen.has(ip)) return;
      seen.add(ip);
      devices.push({ ip, name, type });
    };

    client.on('response', (headers: any, _statusCode: number, rinfo: any) => {
      const st = headers.ST || '';
      const server = headers.SERVER || '';
      const location = headers.LOCATION || '';

      // LG webOS
      if (st.includes('lge-com') || st.includes('webos-second-screen') || server.includes('WebOS')) {
        addDevice(headers, rinfo, 'lg-webos', 'LG webOS TV');
      }
      // Samsung
      else if (st.includes('samsung.com') || server.includes('Samsung') || location.includes(':8001')) {
        addDevice(headers, rinfo, 'samsung', 'Samsung TV');
      }
      // Roku
      else if (st.includes('roku:ecp') || st === 'roku:ecp') {
        addDevice(headers, rinfo, 'roku', 'Roku');
      }
      // Sony Bravia
      else if (st.includes('schemas-sony-com') || server.includes('Sony')) {
        addDevice(headers, rinfo, 'sony-bravia', 'Sony Bravia');
      }
      // DIAL (could be various devices)
      else if (st.includes('dial-multiscreen-org')) {
        // Try to fingerprint further via location URL
        if (location.includes('roku')) {
          addDevice(headers, rinfo, 'roku', 'Roku');
        }
      }
    });

    // Search for common TV service types
    client.search('ssdp:all');

    await new Promise<void>((resolve) => setTimeout(resolve, timeoutMs));
    client.stop();
  } catch (err) {
    console.error('SSDP discovery error:', err);
  }

  return devices;
}
