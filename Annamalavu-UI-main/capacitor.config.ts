import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.annamalavu.tracker',
  appName: 'Annam Alavu',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F8FAFC',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
