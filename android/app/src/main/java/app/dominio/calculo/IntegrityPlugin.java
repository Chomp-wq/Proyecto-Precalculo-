package app.dominio.calculo;

import android.app.Activity;
import android.os.Build;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Plugin de integridad: bloquea capturas, oculta superposiciones y avisa a JS de eventos
 * sospechosos (multiventana, pérdida de foco, intentos de captura). Todo es defensivo:
 * ninguna llamada puede tumbar la app.
 */
@CapacitorPlugin(name = "Integrity")
public class IntegrityPlugin extends Plugin {

    private boolean secure = true;
    private boolean overlaysHidden = false;
    /** La web la permite solo al tocar un campo marcado con data-allow-select (para pegar y seleccionar). */
    private volatile boolean longPressAllowed = false;
    private Activity.ScreenCaptureCallback captureCallback;

    /** Aplica FLAG_SECURE, ocultación de superposiciones y filtro de toques. Se llama desde MainActivity. */
    void applyProtections(Activity activity) {
        try {
            Window window = activity.getWindow();
            window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
            secure = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                try {
                    window.setHideOverlayWindows(true);
                    overlaysHidden = true;
                } catch (Throwable ignored) {
                    overlaysHidden = false;
                }
            }
        } catch (Throwable ignored) {
            // nunca tumbar la app
        }
    }

    /** Endurece la vista del WebView: sin pulsación larga (salvo en campos permitidos), sin háptica, sin toques tapados. */
    void hardenViews(Activity activity) {
        try {
            View root = activity.getWindow().getDecorView();
            root.setFilterTouchesWhenObscured(true);
            View web = getBridge() != null ? getBridge().getWebView() : null;
            if (web != null) {
                web.setFilterTouchesWhenObscured(true);
                web.setHapticFeedbackEnabled(false);
                // true = la pulsación larga se consume y no aparece ningún menú.
                web.setOnLongClickListener(v -> !longPressAllowed);
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    public void load() {
        super.load();
        try {
            Activity activity = getActivity();
            if (activity != null) hardenViews(activity);
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void handleOnStart() {
        super.handleOnStart();
        if (Build.VERSION.SDK_INT >= 34) {
            try {
                Activity activity = getActivity();
                if (activity != null && captureCallback == null) {
                    captureCallback = () -> {
                        try {
                            JSObject o = new JSObject();
                            o.put("at", System.currentTimeMillis());
                            notifyListeners("screenCaptureAttempt", o);
                        } catch (Throwable ignored) {
                        }
                    };
                    activity.registerScreenCaptureCallback(activity.getMainExecutor(), captureCallback);
                }
            } catch (Throwable t) {
                captureCallback = null;
            }
        }
    }

    @Override
    protected void handleOnStop() {
        if (Build.VERSION.SDK_INT >= 34 && captureCallback != null) {
            try {
                Activity activity = getActivity();
                if (activity != null) activity.unregisterScreenCaptureCallback(captureCallback);
            } catch (Throwable ignored) {
            }
            captureCallback = null;
        }
        super.handleOnStop();
    }

    /** Reenviado por MainActivity.onWindowFocusChanged. */
    void notifyWindowFocus(boolean hasFocus) {
        try {
            JSObject o = new JSObject();
            o.put("hasFocus", hasFocus);
            notifyListeners("windowFocusChanged", o);
        } catch (Throwable ignored) {
        }
    }

    /** Reenviado por MainActivity.onMultiWindowModeChanged. */
    void notifyMultiWindow(boolean active) {
        try {
            JSObject o = new JSObject();
            o.put("active", active);
            notifyListeners("multiWindowChanged", o);
        } catch (Throwable ignored) {
        }
    }

    private boolean isMultiWindow() {
        try {
            Activity a = getActivity();
            return a != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && a.isInMultiWindowMode();
        } catch (Throwable t) {
            return false;
        }
    }

    private boolean isDebuggable() {
        try {
            return BuildConfig.DEBUG;
        } catch (Throwable t) {
            return false;
        }
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        try {
            JSObject r = new JSObject();
            r.put("secure", secure);
            r.put("overlaysHidden", overlaysHidden);
            r.put("multiWindow", isMultiWindow());
            r.put("sdkInt", Build.VERSION.SDK_INT);
            r.put("debuggable", isDebuggable());
            call.resolve(r);
        } catch (Throwable t) {
            call.reject("No se pudo leer el estado");
        }
    }

    @PluginMethod
    public void getClock(PluginCall call) {
        try {
            long boot = -1;
            try {
                boot = Settings.Global.getInt(getContext().getContentResolver(), Settings.Global.BOOT_COUNT, -1);
            } catch (Throwable ignored) {
            }
            JSObject r = new JSObject();
            r.put("wallClock", System.currentTimeMillis());
            r.put("elapsedRealtime", android.os.SystemClock.elapsedRealtime());
            r.put("bootCount", boot);
            call.resolve(r);
        } catch (Throwable t) {
            call.reject("No se pudo leer el reloj");
        }
    }

    @PluginMethod
    public void setLongPress(PluginCall call) {
        longPressAllowed = Boolean.TRUE.equals(call.getBoolean("allowed", false));
        call.resolve();
    }

    /** Solo en depuración: permite quitar FLAG_SECURE para tomar capturas. En release se ignora. */
    @PluginMethod
    public void setSecure(PluginCall call) {
        try {
            boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
            final Activity activity = getActivity();
            if (!isDebuggable() || activity == null) {
                JSObject r = new JSObject();
                r.put("secure", true);
                call.resolve(r);
                return;
            }
            activity.runOnUiThread(() -> {
                try {
                    if (enabled) {
                        activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    } else {
                        activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    }
                    secure = enabled;
                } catch (Throwable ignored) {
                }
                JSObject r = new JSObject();
                r.put("secure", secure);
                call.resolve(r);
            });
        } catch (Throwable t) {
            call.reject("No se pudo cambiar la protección");
        }
    }
}
