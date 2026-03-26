import { TVAdapter, RemoteKey, PairResult, TVInfo } from './types';

const KEY_MAP: Record<RemoteKey, string> = {
  UP: 'Up',
  DOWN: 'Down',
  LEFT: 'Left',
  RIGHT: 'Right',
  ENTER: 'Select',
  BACK: 'Back',
  HOME: 'Home',
  MENU: 'Info',
  EXIT: 'Home',
};

export class RokuAdapter implements TVAdapter {
  private ip = '';
  private connected = false;
  private baseUrl = '';

  private async rokuFetch(path: string, method: string = 'POST'): Promise<Response> {
    const resp = await fetch(`${this.baseUrl}${path}`, { method });
    return resp;
  }

  async connect(ip: string): Promise<void> {
    this.ip = ip;
    this.baseUrl = `http://${ip}:8060`;

    // Verify connection by querying device info
    try {
      const resp = await this.rokuFetch('/query/device-info', 'GET');
      if (resp.ok) {
        this.connected = true;
      } else {
        throw new Error(`Roku not responding: ${resp.status}`);
      }
    } catch (err: any) {
      throw new Error(`Cannot connect to Roku at ${ip}: ${err.message}`);
    }
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  async pair(): Promise<PairResult> {
    // Roku has no pairing - it's open on the LAN
    return {
      status: 'success',
      message: 'Roku requires no pairing',
    };
  }

  async sendKey(key: RemoteKey): Promise<void> {
    if (!this.connected) throw new Error('Not connected');
    await this.rokuFetch(`/keypress/${KEY_MAP[key]}`);
  }

  async sendText(text: string): Promise<void> {
    if (!this.connected) throw new Error('Not connected');
    // Roku sends text character by character using Lit_ prefix
    for (const char of text) {
      const encoded = encodeURIComponent(char);
      await this.rokuFetch(`/keypress/Lit_${encoded}`);
    }
  }

  async deleteText(count: number): Promise<void> {
    if (!this.connected) throw new Error('Not connected');
    for (let i = 0; i < count; i++) {
      await this.rokuFetch('/keypress/Backspace');
    }
  }

  async sendEnter(): Promise<void> {
    if (!this.connected) throw new Error('Not connected');
    await this.rokuFetch('/keypress/Enter');
  }

  supportsDirectTextInput(): boolean {
    return true; // Via Lit_ prefix, character by character
  }

  async play(): Promise<void> { await this.rokuFetch('/keypress/Play'); }
  async pause(): Promise<void> { await this.rokuFetch('/keypress/Play'); } // Toggle
  async stop(): Promise<void> { await this.rokuFetch('/keypress/Play'); }
  async rewind(): Promise<void> { await this.rokuFetch('/keypress/Rev'); }
  async fastForward(): Promise<void> { await this.rokuFetch('/keypress/Fwd'); }

  async volumeUp(): Promise<void> { await this.rokuFetch('/keypress/VolumeUp'); }
  async volumeDown(): Promise<void> { await this.rokuFetch('/keypress/VolumeDown'); }
  async mute(): Promise<void> { await this.rokuFetch('/keypress/VolumeMute'); }

  async launchApp(appId: string): Promise<void> {
    if (!this.connected) throw new Error('Not connected');
    // Netflix app ID on Roku is 12
    const rokuAppId = appId === 'netflix' ? '12' : appId;
    await this.rokuFetch(`/launch/${rokuAppId}`);
  }

  async powerOff(): Promise<void> {
    await this.rokuFetch('/keypress/PowerOff');
  }

  async getInfo(): Promise<TVInfo> {
    return {
      name: 'Roku',
      ip: this.ip,
      type: 'roku',
    };
  }
}
