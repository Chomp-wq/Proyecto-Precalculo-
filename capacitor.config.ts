import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.dominio.calculo',
  appName: 'Dominio',
  webDir: 'dist',
  backgroundColor: '#F6F6FB',
  android: {
    // El contenido no debe poder depurarse ni inspeccionarse en compilaciones de release.
    webContentsDebuggingEnabled: false,
    allowMixedContent: false,
    // Color del WebView antes de pintar (tema claro).
    backgroundColor: '#F6F6FB',
  },
};

export default config;
