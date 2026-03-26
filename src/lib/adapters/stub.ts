import { TVAdapter, RemoteKey, PairResult, TVInfo, TVType } from './types';

/**
 * Stub adapter for TV platforms not yet fully implemented.
 * Provides a clear error message directing users to contribute.
 */
export class StubAdapter implements TVAdapter {
  private tvType: TVType;

  constructor(tvType: TVType) {
    this.tvType = tvType;
  }

  private notImplemented(): never {
    throw new Error(`${this.tvType} adapter is not yet implemented. Coming soon!`);
  }

  async connect(): Promise<void> { this.notImplemented(); }
  async disconnect(): Promise<void> {}
  isConnected(): boolean { return false; }
  async pair(): Promise<PairResult> { this.notImplemented(); }
  async sendKey(_key: RemoteKey): Promise<void> { this.notImplemented(); }
  async sendText(_text: string): Promise<void> { this.notImplemented(); }
  async deleteText(_count: number): Promise<void> { this.notImplemented(); }
  async sendEnter(): Promise<void> { this.notImplemented(); }
  supportsDirectTextInput(): boolean { return false; }
  async play(): Promise<void> { this.notImplemented(); }
  async pause(): Promise<void> { this.notImplemented(); }
  async stop(): Promise<void> { this.notImplemented(); }
  async rewind(): Promise<void> { this.notImplemented(); }
  async fastForward(): Promise<void> { this.notImplemented(); }
  async volumeUp(): Promise<void> { this.notImplemented(); }
  async volumeDown(): Promise<void> { this.notImplemented(); }
  async mute(): Promise<void> { this.notImplemented(); }
  async launchApp(_appId: string): Promise<void> { this.notImplemented(); }
  async powerOff(): Promise<void> { this.notImplemented(); }
  async getInfo(): Promise<TVInfo> {
    return { name: this.tvType, ip: '', type: this.tvType };
  }
}
