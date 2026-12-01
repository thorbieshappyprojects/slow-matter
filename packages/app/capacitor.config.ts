import type { CapacitorConfig } from '@capacitor/cli';

/** The iOS shell (ARCHITECTURE.md milestone 8). The web build in dist/ is the whole game. */
const config: CapacitorConfig = {
  appId: 'com.playslowmatter.slowmatter',
  appName: 'Slow Matter',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    backgroundColor: '#05080d',
  },
};

export default config;
