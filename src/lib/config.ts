import fs from 'fs';
import path from 'path';
import os from 'os';
import { TVConfig } from './adapters/types';

const CONFIG_DIR = path.join(os.homedir(), '.netflixremote');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

export function loadConfig(): TVConfig | null {
  try {
    if (!fs.existsSync(CONFIG_FILE)) return null;
    const data = fs.readFileSync(CONFIG_FILE, 'utf-8');
    return JSON.parse(data) as TVConfig;
  } catch {
    return null;
  }
}

export function saveConfig(config: TVConfig): void {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
  config.lastConnected = new Date().toISOString();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

export function clearConfig(): void {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      fs.unlinkSync(CONFIG_FILE);
    }
  } catch {}
}
