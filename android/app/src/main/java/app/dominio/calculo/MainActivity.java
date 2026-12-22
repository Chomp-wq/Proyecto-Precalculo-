package app.dominio.calculo;

import android.content.res.Configuration;
import android.os.Bundle;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;

import androidx.core.splashscreen.SplashScreen;

public class MainActivity extends BridgeActivity {

    private IntegrityPlugin integrity() {
        try {
            if (getBridge() == null) return null;
            PluginHandle h = getBridge().getPlugin("Integrity");
            return h == null ? null : (IntegrityPlugin) h.getInstance();
        } catch (Throwable t) {
            return null;
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(IntegrityPlugin.class);
        registerPlugin(LiveUpdatePlugin.class);
        registerPlugin(DeviceFilesPlugin.class);
        // Antes de que Capacitor lea la ruta web guardada: reversión automática y limpieza por APK nuevo.
        LiveUpdatePlugin.prepareBoot(this);
        try {
            // Antes de mostrar contenido: sin capturas, grabación ni vista previa en recientes.
            getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
        } catch (Throwable ignored) {
        }
        super.onCreate(savedInstanceState);
        IntegrityPlugin p = integrity();
        if (p != null) {
            p.applyProtections(this);
            p.hardenViews(this);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        IntegrityPlugin p = integrity();
        if (p != null) p.notifyWindowFocus(hasFocus);
    }

    @Override
    public void onMultiWindowModeChanged(boolean isInMultiWindowMode, Configuration newConfig) {
        super.onMultiWindowModeChanged(isInMultiWindowMode, newConfig);
        IntegrityPlugin p = integrity();
        if (p != null) p.notifyMultiWindow(isInMultiWindowMode);
    }
}
