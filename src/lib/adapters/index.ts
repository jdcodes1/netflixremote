import { TVAdapter, TVType } from './types';
import { LGWebOSAdapter } from './lg-webos';
import { SamsungAdapter } from './samsung';
import { RokuAdapter } from './roku';
import { StubAdapter } from './stub';

export function createAdapter(type: TVType): TVAdapter {
  switch (type) {
    case 'lg-webos':
      return new LGWebOSAdapter();
    case 'samsung':
      return new SamsungAdapter();
    case 'roku':
      return new RokuAdapter();
    case 'android-tv':
    case 'fire-tv':
    case 'apple-tv':
    case 'sony-bravia':
    case 'vizio':
      return new StubAdapter(type);
    default:
      throw new Error(`Unknown TV type: ${type}`);
  }
}

export const TV_BRANDS: { type: TVType; name: string; supported: boolean; description: string }[] = [
  { type: 'lg-webos', name: 'LG (webOS)', supported: true, description: 'Full support — remote, keyboard, media controls' },
  { type: 'samsung', name: 'Samsung', supported: true, description: 'Full support — remote, keyboard, media controls' },
  { type: 'roku', name: 'Roku', supported: true, description: 'Full support — remote, keyboard, media controls' },
  { type: 'android-tv', name: 'Android TV / Google TV', supported: false, description: 'Coming soon' },
  { type: 'fire-tv', name: 'Amazon Fire TV', supported: false, description: 'Coming soon' },
  { type: 'apple-tv', name: 'Apple TV', supported: false, description: 'Coming soon' },
  { type: 'sony-bravia', name: 'Sony Bravia', supported: false, description: 'Coming soon' },
  { type: 'vizio', name: 'Vizio', supported: false, description: 'Coming soon' },
];

export { type TVAdapter, type TVType } from './types';
