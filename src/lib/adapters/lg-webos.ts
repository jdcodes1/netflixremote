import { TVAdapter, RemoteKey, PairResult, TVInfo } from './types';

// lgtv2 doesn't have types, so we declare the module
let lgtv2: any;
let WS: any;
try {
  lgtv2 = require('lgtv2');
  WS = require('ws');
} catch {
  // Will fail in browser context, only used server-side
}

const KEY_MAP: Record<RemoteKey, string> = {
  UP: 'UP',
  DOWN: 'DOWN',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT',
  ENTER: 'ENTER',
  BACK: 'BACK',
  HOME: 'HOME',
  MENU: 'MENU',
  EXIT: 'EXIT',
};

export class LGWebOSAdapter implements TVAdapter {
  private client: any = null;
  private pointerSocket: any = null;
  private connected = false;
  private ip = '';
  private clientKey: string | null = null;
  private connectPromiseResolve: (() => void) | null = null;
  private connectPromiseReject: ((err: Error) => void) | null = null;
  private pairResolve: ((result: PairResult) => void) | null = null;
  private reconnecting = false;
  private disconnectedManually = false;

  async connect(ip: string, options?: Record<string, unknown>): Promise<void> {
    this.ip = ip;
    this.disconnectedManually = false;
    if (options?.clientKey) {
      this.clientKey = options.clientKey as string;
    }

    return new Promise((resolve, reject) => {
      this.connectPromiseResolve = resolve;
      this.connectPromiseReject = reject;

      // Newer webOS TVs (2018+, webOS 4+) use wss:// on port 3001
      // Older ones use ws:// on port 3000
      // TV uses a self-signed cert, so we must skip TLS verification
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

      const url = `wss://${ip}:3001`;
      const opts: any = {
        url,
        timeout: 15000,
        reconnect: 0, // We handle reconnection ourselves
      };

      if (this.clientKey) {
        opts.clientKey = this.clientKey;
      }

      this.client = lgtv2(opts);

      this.client.on('connect', () => {
        this.connected = true;
        // Get pointer socket path, then connect manually with TLS disabled
        // (lgtv2's internal getSocket doesn't pass TLS options for wss://)
        this.client.request(
          'ssap://com.webos.service.networkinput/getPointerInputSocket',
          (_err: any, data: any) => {
            if (data?.socketPath) {
              const pws = new WS(data.socketPath, { rejectUnauthorized: false });
              pws.on('open', () => {
                this.pointerSocket = {
                  send: (msg: string) => pws.send(msg),
                  close: () => pws.close(),
                };
                if (this.connectPromiseResolve) {
                  this.connectPromiseResolve();
                  this.connectPromiseResolve = null;
                }
              });
              pws.on('error', () => {
                // Pointer socket failed, resolve anyway so other features work
                if (this.connectPromiseResolve) {
                  this.connectPromiseResolve();
                  this.connectPromiseResolve = null;
                }
              });
            } else {
              if (this.connectPromiseResolve) {
                this.connectPromiseResolve();
                this.connectPromiseResolve = null;
              }
            }
          }
        );
      });

      this.client.on('prompt', () => {
        // TV is showing pairing dialog
        // If we're in a pair() call, resolve with pending
        if (this.pairResolve) {
          this.pairResolve({
            status: 'pending',
            message: 'Please accept the connection on your TV',
          });
          this.pairResolve = null;
        }
      });

      this.client.on('error', (err: any) => {
        if (this.connectPromiseReject) {
          let message = err.message || String(err);
          if (message.includes('ECONNRESET') || message.includes('ECONNREFUSED')) {
            message = `Cannot reach TV at ${ip}. Make sure the TV is powered on (not in standby) and on the same network.`;
          } else if (message.includes('ETIMEDOUT') || message.includes('EHOSTUNREACH')) {
            message = `TV at ${ip} is not reachable. Check the IP address and network connection.`;
          }
          this.connectPromiseReject(new Error(message));
          this.connectPromiseReject = null;
        }
      });

      this.client.on('close', () => {
        this.connected = false;
        this.pointerSocket = null;
        this.client = null;
        // Auto-reconnect unless manually disconnected
        if (!this.disconnectedManually && !this.reconnecting) {
          this.reconnecting = true;
          setTimeout(() => {
            this.reconnecting = false;
            this.connect(this.ip, this.clientKey ? { clientKey: this.clientKey } : undefined).catch(() => {});
          }, 3000);
        }
      });

      // Capture the client key when registered
      const origOnMessage = this.client.ws?.onmessage;
      if (this.client.ws) {
        const self = this;
        const origHandler = this.client.ws.onmessage;
        this.client.ws.onmessage = function (event: any) {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'registered' && msg.payload?.['client-key']) {
              self.clientKey = msg.payload['client-key'];
            }
          } catch {}
          if (origHandler) origHandler.call(this, event);
        };
      }

      // Timeout
      setTimeout(() => {
        if (this.connectPromiseReject) {
          this.connectPromiseReject(new Error('Connection timeout'));
          this.connectPromiseReject = null;
        }
      }, 20000);
    });
  }

  async disconnect(): Promise<void> {
    this.disconnectedManually = true;
    if (this.pointerSocket) {
      this.pointerSocket.close();
    }
    if (this.client) {
      this.client.disconnect();
      this.client = null;
      this.pointerSocket = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  async pair(): Promise<PairResult> {
    // If already connected with a key, we're already paired
    if (this.connected && this.clientKey) {
      return {
        status: 'success',
        message: 'Already paired',
        credentials: { clientKey: this.clientKey },
      };
    }

    // The pairing happens during connect — the TV shows a prompt
    // We need to wait for the user to accept
    return new Promise((resolve) => {
      this.pairResolve = resolve;

      // If already connected (prompt already shown), just wait
      // If not connected, start connection
      if (!this.client) {
        this.connect(this.ip).then(() => {
          if (this.clientKey) {
            resolve({
              status: 'success',
              message: 'Paired successfully',
              credentials: { clientKey: this.clientKey },
            });
          }
        }).catch((err) => {
          resolve({
            status: 'failed',
            message: err.message,
          });
        });
      } else {
        // Already connecting, wait for registration
        setTimeout(() => {
          if (this.clientKey) {
            resolve({
              status: 'success',
              message: 'Paired successfully',
              credentials: { clientKey: this.clientKey },
            });
          } else {
            resolve({
              status: 'pending',
              message: 'Waiting for TV acceptance. Please accept on your TV screen.',
            });
          }
        }, 2000);
      }
    });
  }

  async sendKey(key: RemoteKey): Promise<void> {
    if (!this.pointerSocket) {
      throw new Error('Not connected or pointer socket unavailable');
    }
    const buttonName = KEY_MAP[key];
    this.pointerSocket.send(`type:button\nname:${buttonName}\n\n`);
  }

  // Netflix uses its own letter grid, so we navigate it via d-pad.
  // Netflix QWERTY grid layout:
  // Row 0: Q W E R T Y U I O P  (10 cols)
  // Row 1: A S D F G H J K L    (9 cols)
  // Row 2: Z X C V B N M        (7 cols)
  private static NETFLIX_GRID: string[][] = [
    ['Q','W','E','R','T','Y','U','I','O','P'],
    ['A','S','D','F','G','H','J','K','L'],
    ['Z','X','C','V','B','N','M'],
  ];

  private gridRow = 0;
  private gridCol = 0;

  private findCharOnGrid(ch: string): { row: number; col: number } | null {
    const upper = ch.toUpperCase();
    for (let r = 0; r < LGWebOSAdapter.NETFLIX_GRID.length; r++) {
      const c = LGWebOSAdapter.NETFLIX_GRID[r].indexOf(upper);
      if (c !== -1) return { row: r, col: c };
    }
    return null;
  }

  private async pressButton(name: string): Promise<void> {
    if (!this.pointerSocket) throw new Error('Pointer socket unavailable');
    this.pointerSocket.send(`type:button\nname:${name}\n\n`);
    // Small delay so the TV can process each press
    await new Promise(r => setTimeout(r, 100));
  }

  async sendText(text: string): Promise<void> {
    if (!this.pointerSocket) throw new Error('Not connected');
    for (const ch of text) {
      if (ch === ' ') {
        // Space key is typically accessed via a SPACE button or we skip
        await this.pressButton('ENTER');
        continue;
      }
      const pos = this.findCharOnGrid(ch);
      if (!pos) continue; // Skip characters not on grid

      // Navigate to the target position
      const dRow = pos.row - this.gridRow;
      const dCol = pos.col - this.gridCol;

      const vertDir = dRow > 0 ? 'DOWN' : 'UP';
      for (let i = 0; i < Math.abs(dRow); i++) {
        await this.pressButton(vertDir);
      }

      const horizDir = dCol > 0 ? 'RIGHT' : 'LEFT';
      for (let i = 0; i < Math.abs(dCol); i++) {
        await this.pressButton(horizDir);
      }

      // Press ENTER to select the letter
      await this.pressButton('ENTER');
      this.gridRow = pos.row;
      this.gridCol = pos.col;
    }
  }

  async deleteText(count: number): Promise<void> {
    // Navigate to delete/backspace on the TV or just send BACK key
    for (let i = 0; i < count; i++) {
      if (!this.pointerSocket) throw new Error('Not connected');
      this.pointerSocket.send('type:button\nname:BACK\n\n');
      await new Promise(r => setTimeout(r, 100));
    }
  }

  async sendEnter(): Promise<void> {
    if (!this.pointerSocket) throw new Error('Not connected');
    this.pointerSocket.send('type:button\nname:ENTER\n\n');
  }

  supportsDirectTextInput(): boolean {
    return true;
  }

  private async mediaControl(action: string): Promise<void> {
    if (!this.client || !this.connected) throw new Error('Not connected');
    return new Promise((resolve, reject) => {
      this.client.request(`ssap://media.controls/${action}`, {}, (err: any) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async play(): Promise<void> { return this.mediaControl('play'); }
  async pause(): Promise<void> { return this.mediaControl('pause'); }
  async stop(): Promise<void> { return this.mediaControl('stop'); }
  async rewind(): Promise<void> { return this.mediaControl('rewind'); }
  async fastForward(): Promise<void> { return this.mediaControl('fastForward'); }

  async volumeUp(): Promise<void> {
    if (!this.client || !this.connected) throw new Error('Not connected');
    return new Promise((resolve, reject) => {
      this.client.request('ssap://audio/volumeUp', {}, (err: any) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async volumeDown(): Promise<void> {
    if (!this.client || !this.connected) throw new Error('Not connected');
    return new Promise((resolve, reject) => {
      this.client.request('ssap://audio/volumeDown', {}, (err: any) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async mute(): Promise<void> {
    if (!this.client || !this.connected) throw new Error('Not connected');
    return new Promise((resolve, reject) => {
      this.client.request('ssap://audio/setMute', { mute: true }, (err: any) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async launchApp(appId: string): Promise<void> {
    if (!this.client || !this.connected) throw new Error('Not connected');
    return new Promise((resolve, reject) => {
      this.client.request('ssap://system.launcher/launch', { id: appId }, (err: any) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async powerOff(): Promise<void> {
    if (!this.client || !this.connected) throw new Error('Not connected');
    return new Promise((resolve, reject) => {
      this.client.request('ssap://system/turnOff', {}, (err: any) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async getInfo(): Promise<TVInfo> {
    return {
      name: 'LG webOS TV',
      ip: this.ip,
      type: 'lg-webos',
    };
  }

  getClientKey(): string | null {
    return this.clientKey;
  }
}
