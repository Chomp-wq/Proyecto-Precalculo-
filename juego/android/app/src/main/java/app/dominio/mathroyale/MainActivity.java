package app.dominio.mathroyale;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LiveUpdatePlugin.class);
        // Antes de que Capacitor lea la ruta web guardada: reversión automática y limpieza por APK nuevo.
        LiveUpdatePlugin.prepareBoot(this);
        super.onCreate(savedInstanceState);
    }
}
