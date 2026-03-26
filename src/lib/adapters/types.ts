export type TVType = 'lg-webos' | 'samsung' | 'roku' | 'android-tv' | 'fire-tv' | 'apple-tv' | 'sony-bravia' | 'vizio';

export type RemoteKey = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'ENTER' | 'BACK' | 'HOME' | 'MENU' | 'EXIT';
export type MediaAction = 'play' | 'pause' | 'stop' | 'rewind' | 'fastForward';
export type VolumeAction = 'up' | 'down' | 'mute';

export interface TVInfo {
  name: string;
  model?: string;
  ip: string;
  type: TVType;
}

export interface PairResult {
  status: 'success' | 'pending' | 'failed';
  message: string;
  credentials?: Record<string, string>;
}

export interface DiscoveredTV {
  ip: string;
  name: string;
  type: TVType;
  model?: string;
}

export interface TVConfig {
  type: TVType;
  ip: string;
  credentials?: Record<string, string>;
  name?: string;
  lastConnected?: string;
}

export interface TVAdapter {
  connect(ip: string, options?: Record<string, unknown>): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  pair(): Promise<PairResult>;
  sendKey(key: RemoteKey): Promise<void>;
  sendText(text: string): Promise<void>;
  deleteText(count: number): Promise<void>;
  sendEnter(): Promise<void>;
  supportsDirectTextInput(): boolean;
  play(): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  rewind(): Promise<void>;
  fastForward(): Promise<void>;
  volumeUp(): Promise<void>;
  volumeDown(): Promise<void>;
  mute(): Promise<void>;
  launchApp(appId: string): Promise<void>;
  powerOff(): Promise<void>;
  getInfo(): Promise<TVInfo>;
}
