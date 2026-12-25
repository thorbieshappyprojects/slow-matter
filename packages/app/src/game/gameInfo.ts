import { registerPlugin } from '@capacitor/core';

export interface Info {
  version: string;
  build: string;
}
export const gameInfo = registerPlugin<{
  info(): Promise<Info>;
  exportSave(options: { name: string; data: string }): Promise<{ saved: boolean }>;
  prepare(): Promise<void>;
}>('GameInfo');
