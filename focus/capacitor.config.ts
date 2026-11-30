import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bmwanje.focus',
  appName: 'Focus',
  webDir: 'public',
  bundledWebRuntime: false,
  android: { allowMixedContent: false }
};

export default config;
