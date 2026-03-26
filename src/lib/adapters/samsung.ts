import { TVAdapter, RemoteKey, PairResult, TVInfo } from './types';

let WebSocket: any;
try {
  WebSocket = require('ws');
} catch {
  // Only available server-side
}

const KEY_MAP: Record<RemoteKey, string> = {
  UP: 'KEY_UP',
  DOWN: 'KEY_DOWN',
  LEFT: 'KEY_LEFT',
  RIGHT: 'KEY_RIGHT',
  ENTER: 'KEY_ENTER',
  BACK: 'KEY_RETURN',
  HOME: 'KEY_HOME',
  MENU: 'KEY_MENU',
  EXIT: 'KEY_EXIT',
};

const MEDIA_KEY_MAP: Record<string, string> = {
  play: 'KEY_PLAY',
  pause: 'KEY_PAUSE',
  stop: 'KEY_STOP',
  rewind: 'KEY_REWIND',
  fastForward: 'KEY_FF',
};

export class SamsungAdapter implements TVAdapter {
  private ws: WebSocket | null = null;
  private connected = false;
  private ip = '';
  private token: string | null = null;
  private appName = 'TmV0ZmxpeFJlbW90ZQ=='; // "NetflixRemote" base64

  async connect(ip: string, options?: Record<string, unknown>): Promise<void> {
    this.ip = ip;
    if (options?.token) {
      this.token = options.token as string;
    }

    return new Promise((resolve, reject) => {
      let url = `ws://${ip}:8001/api/v2/channels/samsung.remote.control?name=${this.appName}`;
      if (this.token) {
        url += `&token=${this.token}`;
      }

      const ws = new WebSocket(url);
      this.ws = ws;

      ws.on('open', () => {
        this.connected = true;
      });

      ws.on('message', (data: Buffer) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.event === 'ms.channel.connect') {
            if (msg.data?.token) {
              this.token = msg.data.token;
            }
            resolve();
          }
        } catch {}
      });

      ws.on('error', (err: Error) => reject(err));
      ws.on('close', () => {
        this.connected = false;
      });

      setTimeout(() => reject(new Error('Connection timeout')), 15000);
    });
  }

  async disconnect(): Promise<void> {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  async pair(): Promise<PairResult> {
    // Samsung pairing happens during connect - TV shows Allow/Deny popup
    if (this.connected && this.token) {
      return {
        status: 'success',
        message: 'Paired successfully',
        credentials: { token: this.token },
      };
    }

    try {
      await this.connect(this.ip);
      return {
        status: this.token ? 'success' : 'pending',
        message: this.token ? 'Paired successfully' : 'Please accept on your TV',
        credentials: this.token ? { token: this.token } : undefined,
      };
    } catch (err: any) {
      return { status: 'failed', message: err.message };
    }
  }

  private sendCommand(key: string): void {
    if (!this.ws || !this.connected) throw new Error('Not connected');
    this.ws.send(JSON.stringify({
      method: 'ms.remote.control',
      params: {
        Cmd: 'Click',
        DataOfCmd: key,
        Option: 'false',
        TypeOfRemote: 'SendRemoteKey',
      },
    }));
  }

  async sendKey(key: RemoteKey): Promise<void> {
    this.sendCommand(KEY_MAP[key]);
  }

  async sendText(text: string): Promise<void> {
    if (!this.ws || !this.connected) throw new Error('Not connected');
    this.ws.send(JSON.stringify({
      method: 'ms.remote.control',
      params: {
        Cmd: text,
        DataOfCmd: text,
        Option: 'false',
        TypeOfRemote: 'SendInputString',
      },
    }));
  }

  async deleteText(count: number): Promise<void> {
    // Samsung doesn't have a direct delete-n-chars API, so send backspace keys
    for (let i = 0; i < count; i++) {
      this.sendCommand('KEY_BACKSPACE');
    }
  }

  async sendEnter(): Promise<void> {
    this.sendCommand('KEY_ENTER');
  }

  supportsDirectTextInput(): boolean {
    return true;
  }

  async play(): Promise<void> { this.sendCommand(MEDIA_KEY_MAP.play); }
  async pause(): Promise<void> { this.sendCommand(MEDIA_KEY_MAP.pause); }
  async stop(): Promise<void> { this.sendCommand(MEDIA_KEY_MAP.stop); }
  async rewind(): Promise<void> { this.sendCommand(MEDIA_KEY_MAP.rewind); }
  async fastForward(): Promise<void> { this.sendCommand(MEDIA_KEY_MAP.fastForward); }

  async volumeUp(): Promise<void> { this.sendCommand('KEY_VOLUP'); }
  async volumeDown(): Promise<void> { this.sendCommand('KEY_VOLDOWN'); }
  async mute(): Promise<void> { this.sendCommand('KEY_MUTE'); }

  async launchApp(appId: string): Promise<void> {
    // Samsung uses deep links or app IDs
    if (appId === 'netflix') {
      this.sendCommand('KEY_HDMI'); // Fallback - proper launch requires Smart View SDK
      // Alternative: use REST API at http://IP:8001/api/v2/applications/Netflix
    }
  }

  async powerOff(): Promise<void> {
    this.sendCommand('KEY_POWER');
  }

  async getInfo(): Promise<TVInfo> {
    return {
      name: 'Samsung TV',
      ip: this.ip,
      type: 'samsung',
    };
  }

  getToken(): string | null {
    return this.token;
  }
}
