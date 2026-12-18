import { registerPlugin } from '@capacitor/core';

export interface Info {
  version: string;
  build: string;
}
export const gameInfo = registerPlugin<{ info(): Promise<Info>; prepare(): Promise<void> }>(
  'GameInfo',
);
