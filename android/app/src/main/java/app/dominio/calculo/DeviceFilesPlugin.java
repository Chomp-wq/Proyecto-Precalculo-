package app.dominio.calculo;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.speech.tts.TextToSpeech;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Archivos y texto del dispositivo con los selectores del sistema (sin permisos): guardar, abrir, compartir y
 * portapapeles. Ningún método rechaza: el resultado dice si se pudo.
 */
@CapacitorPlugin(name = "DeviceFiles")
public class DeviceFilesPlugin extends Plugin {

    private static final int MAX_BYTES = 2 * 1024 * 1024;
    // Un Intent viaja por Binder: con textos enormes el sistema falla.
    private static final int MAX_SHARE_CHARS = 200_000;
    private static final ExecutorService IO = Executors.newSingleThreadExecutor();

    // ---------------------------------------------------------------------------------------------
    // Guardar
    // ---------------------------------------------------------------------------------------------

    @PluginMethod
    public void saveText(PluginCall call) {
        try {
            String name = call.getString("name", "dominio.txt");
            String text = call.getString("text");
            if (text == null) {
                saved(call, "failed");
                return;
            }
            // El texto espera en un archivo y sale de la llamada: Capacitor guarda los datos de la llamada en el
            // estado de la actividad (con un texto grande se cae), y así sobrevive si el sistema cierra la app
            // mientras el selector está abierto.
            write(new FileOutputStream(pendingFile()), text.getBytes(StandardCharsets.UTF_8));
            call.getData().remove("text");

            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            // Con un tipo que no corresponda a la extensión, algunos selectores le agregan otra.
            String type = name.endsWith(".txt") ? "text/plain" : name.endsWith(".json") ? "application/json" : "application/octet-stream";
            intent.setType(type);
            intent.putExtra(Intent.EXTRA_TITLE, name);
            startActivityForResult(call, intent, "saveResult");
        } catch (Throwable t) {
            saved(call, "failed");
        }
    }

    @ActivityCallback
    private void saveResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        final Uri uri = uriOf(result);
        if (uri == null) {
            pendingFile().delete();
            saved(call, "cancelled");
            return;
        }
        IO.execute(() -> {
            try {
                byte[] bytes = readAll(new FileInputStream(pendingFile()), Integer.MAX_VALUE);
                // «wt»: si la persona eligió un archivo que ya existía, se reemplaza completo.
                write(getContext().getContentResolver().openOutputStream(uri, "wt"), bytes);
                saved(call, "saved");
            } catch (Throwable t) {
                saved(call, "failed");
            } finally {
                pendingFile().delete();
            }
        });
    }

    private File pendingFile() {
        return new File(getContext().getCacheDir(), "devicefiles-pending");
    }

    private static void saved(PluginCall call, String result) {
        JSObject r = new JSObject();
        r.put("result", result);
        call.resolve(r);
    }

    // ---------------------------------------------------------------------------------------------
    // Abrir
    // ---------------------------------------------------------------------------------------------

    @PluginMethod
    public void openText(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            // Cualquier tipo: los archivos que llegan por mensaje suelen venir sin tipo de texto.
            intent.setType("*/*");
            startActivityForResult(call, intent, "openResult");
        } catch (Throwable t) {
            openFailed(call);
        }
    }

    @ActivityCallback
    private void openResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        final Uri uri = uriOf(result);
        if (uri == null) {
            text(call, null);
            return;
        }
        IO.execute(() -> {
            try {
                byte[] bytes = readAll(getContext().getContentResolver().openInputStream(uri), MAX_BYTES);
                // UTF-8 estricto: un archivo que no es texto se rechaza en vez de llegar con símbolos raros.
                String s = StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes))
                    .toString();
                text(call, s.startsWith("\uFEFF") ? s.substring(1) : s);
            } catch (Throwable t) {
                openFailed(call);
            }
        });
    }

    /** No es lo mismo que cancelar: la pantalla debe poder avisar. */
    private static void openFailed(PluginCall call) {
        JSObject r = new JSObject();
        r.put("text", (String) null);
        r.put("failed", true);
        call.resolve(r);
    }

    private static void text(PluginCall call, String s) {
        JSObject r = new JSObject();
        r.put("text", s);
        call.resolve(r);
    }

    private static Uri uriOf(ActivityResult result) {
        if (result == null || result.getResultCode() != Activity.RESULT_OK || result.getData() == null) return null;
        return result.getData().getData();
    }

    /** Lee todo y cierra; falla si pasa de `max` bytes. */
    private static byte[] readAll(InputStream in, int max) throws IOException {
        if (in == null) throw new IOException("Sin acceso al archivo");
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) {
                if (n > max - out.size()) throw new IOException("Archivo demasiado grande");
                out.write(buf, 0, n);
            }
            return out.toByteArray();
        } finally {
            in.close();
        }
    }

    private static void write(OutputStream out, byte[] bytes) throws IOException {
        if (out == null) throw new IOException("Sin acceso al archivo");
        try {
            out.write(bytes);
        } finally {
            out.close();
        }
    }

    // ---------------------------------------------------------------------------------------------
    // Compartir, portapapeles y voz
    // ---------------------------------------------------------------------------------------------

    @PluginMethod
    public void shareText(PluginCall call) {
        String title = call.getString("title", "");
        String value = call.getString("text", "");
        onUi(call, () -> {
            if (value.length() > MAX_SHARE_CHARS) return false;
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_SUBJECT, title);
            send.putExtra(Intent.EXTRA_TEXT, value);
            getActivity().startActivity(Intent.createChooser(send, title));
            return true;
        });
    }

    @PluginMethod
    public void copyText(PluginCall call) {
        String value = call.getString("text", "");
        onUi(call, () -> {
            clipboard().setPrimaryClip(ClipData.newPlainText("Dominio", value));
            return true;
        });
    }

    @PluginMethod
    public void readClipboard(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            String s = null;
            try {
                ClipData clip = clipboard().getPrimaryClip();
                CharSequence c = clip == null || clip.getItemCount() == 0 ? null : clip.getItemAt(0).getText();
                if (c != null && c.length() <= MAX_BYTES) s = c.toString();
            } catch (Throwable ignored) {
            }
            text(call, s);
        });
    }

    /** Abre la instalación de voces del motor de voz o, si no existe, los ajustes de texto a voz. */
    @PluginMethod
    public void openVoiceInstall(PluginCall call) {
        onUi(call, () -> {
            try {
                getActivity().startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA));
            } catch (Throwable t) {
                getActivity().startActivity(new Intent("com.android.settings.TTS_SETTINGS"));
            }
            return true;
        });
    }

    private ClipboardManager clipboard() {
        return (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
    }

    private interface Task {
        boolean run() throws Exception;
    }

    private void onUi(PluginCall call, Task task) {
        getActivity().runOnUiThread(() -> {
            boolean ok = false;
            try {
                ok = task.run();
            } catch (Throwable ignored) {
            }
            JSObject r = new JSObject();
            r.put("ok", ok);
            call.resolve(r);
        });
    }
}
