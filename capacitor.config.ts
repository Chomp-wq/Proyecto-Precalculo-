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
    // La versión web se compila para Chrome 90; con un WebView anterior quedaría en blanco.
    minWebViewVersion: 90,
  },
  server: {
    // Página estática (public/webview.html) que explica cómo actualizar el WebView.
    errorPath: 'webview.html',
  },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_dominio', iconColor: '#4338CA' },
  },
};

export default config;
