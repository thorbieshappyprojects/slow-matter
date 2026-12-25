import type { CapacitorConfig } from '@capacitor/cli';

/** The phone shells (ARCHITECTURE.md milestones 8 and 9). The web build in dist/ is the whole game. */
const config: CapacitorConfig = {
  appId: 'com.playslowmatter.slowmatter',
  appName: 'Slow Matter',
  webDir: 'dist',
  includePlugins: ['@capacitor/filesystem', '@capacitor/local-notifications'],
  ios: {
    contentInset: 'never',
    backgroundColor: '#05080d',
  },
  android: {
    backgroundColor: '#05080d',
  },
  plugins: {
    // The game is always dark: light status bar and gesture bar icons.
    SystemBars: { style: 'DARK' },
    // Android draws the small icon as a silhouette in this tint (Cyan from the palette).
    LocalNotifications: { smallIcon: 'ic_stat_slow_matter', iconColor: '#6CB7C9' },
  },
};

export default config;
