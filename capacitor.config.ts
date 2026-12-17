import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.medtrack.app',
  appName: 'MedTrack',
  webDir: 'dist',
  server: { androidScheme: 'https' },
};

export default config;