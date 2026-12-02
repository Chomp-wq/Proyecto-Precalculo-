import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.dominio.calculo',
  appName: 'Dominio',
  webDir: 'dist',
  android: {
    // El contenido no debe poder depurarse ni inspeccionarse en compilaciones de release.
    webContentsDebuggingEnabled: false,
    allowMixedContent: false,
  },
};

export default config;
