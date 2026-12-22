package app.dominio.mathroyale;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Handler;
import android.os.Looper;

import androidx.core.content.pm.PackageInfoCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Actualizaciones web en vivo (OTA). Descarga un paquete con el código web nuevo, lo verifica, lo descomprime
 * en filesDir/ota/&lt;versión&gt;/ y lo deja listo para el siguiente arranque en frío. Nunca recarga la
 * pantalla en uso. Si la versión nueva no llama a ready() en 15 s, el siguiente arranque vuelve a la anterior.
 *
 * Mismo archivo en Dominio y Math Royale (se genera desde tools/ota/LiveUpdatePlugin.java.tpl).
 */
@CapacitorPlugin(name = "LiveUpdate")
public class LiveUpdatePlugin extends Plugin {

    static final String APP_ID = "mathroyale";
    private static final String PREFS = "LiveUpdate";
    // Mismo almacén y clave que lee Capacitor al arrancar (plugin WebView de @capacitor/android).
    private static final String CAP_PREFS = "CapWebViewSettings";
    private static final String CAP_SERVER_PATH = "serverBasePath";

    private static final long READY_TIMEOUT_MS = 15000;
    private static final int MAX_ATTEMPTS = 3;
    private static final int MAX_REDIRECTS = 5;
    private static final long MAX_MANIFEST_BYTES = 64 * 1024;
    private static final long MAX_BUNDLE_BYTES = 150L * 1024 * 1024;
    private static final long MAX_UNZIPPED_BYTES = 400L * 1024 * 1024;
    private static final int MAX_ENTRIES = 20000;
    private static final String RELEASE_PATH_PREFIX = "/Chomp-wq/Proyecto-Precalculo-/releases/download/";
    private static final Set<String> HOSTS = new HashSet<>(Arrays.asList("github.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com"));
    private static final Pattern VERSION_RE = Pattern.compile("^\\d{1,6}\\.\\d{1,6}\\.\\d{1,6}(-[0-9A-Za-z.-]{1,32})?$");
    private static final Pattern SHA_RE = Pattern.compile("^[0-9a-f]{64}$");
    private static final Pattern FILE_RE = Pattern.compile("^bundle-[0-9A-Za-z.-]{1,48}\\.zip$");
    private static final Object LOCK = new Object();

    /**
     * Red y descompresión van aquí: el hilo de plugins de Capacitor es único y mientras está ocupado no se
     * atiende nada más (ni los guardados). Es un solo hilo y estático para que nunca haya dos descargas a la
     * vez sobre la carpeta temporal, ni aunque se recree la actividad.
     */
    private static final ExecutorService NET = Executors.newSingleThreadExecutor();
    /** Sube con cada reset(): una descarga que empezó antes ya no deja nada pendiente. */
    private static int resets = 0;

    /** Versión OTA que este proceso está sirviendo ("" = la integrada en el APK). Nunca se borra en caliente. */
    private static String running = "";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private Runnable timeout;

    // ---------------------------------------------------------------------------------------------
    // Arranque (se llama desde MainActivity.onCreate ANTES de super.onCreate, o sea antes de que
    // Capacitor lea serverBasePath)
    // ---------------------------------------------------------------------------------------------

    static void prepareBoot(Context ctx) {
        try {
            synchronized (LOCK) {
                SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
                long[] bin = binaryStamp(ctx);
                if (bin[0] != sp.getLong("binCode", -1) || bin[1] != sp.getLong("binUpdated", -1)) {
                    // APK nuevo (o reinstalado): lo integrado manda; se tira todo lo OTA.
                    deleteRecursive(otaRoot(ctx));
                    SharedPreferences.Editor e = sp.edit().clear();
                    e.putLong("binCode", bin[0]).putLong("binUpdated", bin[1]);
                    e.commit();
                    setCapPath(ctx, "");
                    running = "";
                    return;
                }
                String active = sp.getString("active", "");
                if (!active.isEmpty()) {
                    boolean ok = hasIndex(versionDir(ctx, active));
                    boolean confirmed = sp.getBoolean("confirmed", false);
                    int attempts = sp.getInt("attempts", 0);
                    if (!ok || (!confirmed && (sp.getBoolean("timedOut", false) || attempts >= MAX_ATTEMPTS))) {
                        rollback(ctx, sp);
                    } else if (!confirmed) {
                        sp.edit().putInt("attempts", attempts + 1).commit();
                    }
                }
                active = sp.getString("active", "");
                setCapPath(ctx, active.isEmpty() ? "" : versionDir(ctx, active).getAbsolutePath());
                running = active;
                cleanup(ctx, sp, false);
            }
        } catch (Throwable t) {
            // Ante cualquier fallo se usa la versión integrada: nunca se bloquea el arranque.
            try {
                setCapPath(ctx, "");
            } catch (Throwable ignored) {
            }
            running = "";
        }
    }

    /** Vuelve a la última versión que funcionó (o a la integrada) y marca la mala para no bajarla otra vez. */
    private static void rollback(Context ctx, SharedPreferences sp) {
        String bad = sp.getString("active", "");
        Set<String> badSet = readBad(sp);
        if (!bad.isEmpty()) badSet.add(bad);
        String good = sp.getString("lastGood", "");
        if (good.isEmpty() || good.equals(bad) || !hasIndex(versionDir(ctx, good))) good = "";
        sp.edit()
            .putString("bad", join(badSet))
            .putString("active", good)
            .putBoolean("confirmed", true)
            .putString("lastGood", good)
            .putInt("attempts", 0)
            .putBoolean("timedOut", false)
            .commit();
        if (!bad.isEmpty()) deleteRecursive(versionDir(ctx, bad));
    }

    @Override
    public void load() {
        super.load();
        try {
            final Context ctx = getContext();
            final SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            if (!sp.getString("active", "").isEmpty() && !sp.getBoolean("confirmed", false)) {
                timeout = new Runnable() {
                    @Override
                    public void run() {
                        synchronized (LOCK) {
                            if (!sp.getBoolean("confirmed", false) && sp.getString("active", "").equals(running)) sp.edit().putBoolean("timedOut", true).commit();
                        }
                    }
                };
                handler.postDelayed(timeout, READY_TIMEOUT_MS);
            }
        } catch (Throwable ignored) {
        }
    }

    // ---------------------------------------------------------------------------------------------
    // Métodos de JavaScript
    // ---------------------------------------------------------------------------------------------

    @PluginMethod
    public void check(final PluginCall call) {
        NET.execute(() -> runCheck(call));
    }

    private void runCheck(PluginCall call) {
        try {
            String url = call.getString("manifestUrl");
            if (url == null || !allowedStart(url)) {
                call.reject("URL del manifiesto no permitida");
                return;
            }
            byte[] raw = fetchSmall(url, MAX_MANIFEST_BYTES);
            JSONObject m = new JSONObject(new String(raw, "UTF-8"));
            // Antes de aceptar nada: la app del manifiesto debe ser esta.
            if (!APP_ID.equals(m.optString("app"))) {
                call.reject("El manifiesto es de otra app");
                return;
            }
            String version = m.optString("version");
            String sha = m.optString("sha256").toLowerCase(Locale.ROOT);
            String file = m.optString("file");
            long size = m.optLong("size", -1);
            if (!VERSION_RE.matcher(version).matches() || !SHA_RE.matcher(sha).matches()
                || !FILE_RE.matcher(file).matches() || size <= 0 || size > MAX_BUNDLE_BYTES || m.optInt("nativeMin", -1) < 0) {
                call.reject("Manifiesto inválido");
                return;
            }
            JSObject out = new JSObject();
            out.put("app", APP_ID);
            out.put("version", version);
            out.put("nativeMin", m.optInt("nativeMin"));
            out.put("file", file);
            out.put("sha256", sha);
            out.put("size", size);
            out.put("notes", m.optString("notes", ""));
            synchronized (LOCK) {
                out.put("blocked", readBad(prefs()).contains(version));
            }
            call.resolve(out);
        } catch (Throwable t) {
            fail(call, t);
        }
    }

    @PluginMethod
    public void download(final PluginCall call) {
        NET.execute(() -> runDownload(call));
    }

    private void runDownload(PluginCall call) {
        File tmp = null;
        try {
            String url = call.getString("url");
            String version = call.getString("version");
            String sha = call.getString("sha256") == null ? "" : call.getString("sha256").toLowerCase(Locale.ROOT);
            Long sizeObj = call.getLong("size");
            long size = sizeObj == null ? -1 : sizeObj;
            String app = call.getString("app");
            if (app != null && !APP_ID.equals(app)) {
                call.reject("El paquete es de otra app");
                return;
            }
            if (url == null || !allowedStart(url) || version == null || !VERSION_RE.matcher(version).matches()
                || !SHA_RE.matcher(sha).matches() || size <= 0 || size > MAX_BUNDLE_BYTES) {
                call.reject("Datos de descarga inválidos");
                return;
            }
            Context ctx = getContext();
            final int startedAt;
            synchronized (LOCK) {
                startedAt = resets;
                if (readBad(prefs()).contains(version)) {
                    call.reject("Esa versión falló antes y no se vuelve a bajar");
                    return;
                }
                if (hasIndex(versionDir(ctx, version))) {
                    setPending(ctx, version);
                    JSObject r = new JSObject();
                    r.put("version", version);
                    call.resolve(r);
                    return;
                }
            }
            File root = otaRoot(ctx);
            tmp = new File(root, "tmp");
            deleteRecursive(tmp);
            if (!tmp.mkdirs()) throw new IOException("No se pudo crear la carpeta temporal");
            File zip = new File(tmp, "bundle.zip");

            // 1) Descarga con límite de tamaño y sha256 al vuelo.
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            HttpURLConnection c = openFollowing(url);
            try {
                long declared = c.getContentLength();
                if (declared > size) throw new IOException("El paquete es más grande de lo declarado");
                InputStream in = c.getInputStream();
                OutputStream out = new FileOutputStream(zip);
                try {
                    byte[] buf = new byte[32 * 1024];
                    long got = 0;
                    int lastPct = -1;
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        got += n;
                        if (got > size) throw new IOException("El paquete es más grande de lo declarado");
                        md.update(buf, 0, n);
                        out.write(buf, 0, n);
                        int pct = (int) (got * 100 / size);
                        if (pct != lastPct) {
                            lastPct = pct;
                            JSObject ev = new JSObject();
                            ev.put("pct", pct);
                            ev.put("received", got);
                            ev.put("total", size);
                            notifyListeners("progress", ev);
                        }
                    }
                    if (got != size) throw new IOException("Tamaño distinto al declarado");
                } finally {
                    out.close();
                    in.close();
                }
            } finally {
                c.disconnect();
            }
            if (!hex(md.digest()).equals(sha)) throw new IOException("sha256 no coincide");

            // 2) Descompresión segura en una carpeta temporal y validación del contenido.
            File dest = new File(tmp, "x");
            if (!dest.mkdirs()) throw new IOException("No se pudo crear la carpeta de destino");
            unzipSafely(zip, dest);
            if (!new File(dest, "index.html").isFile()) throw new IOException("El paquete no trae index.html");

            // 3) Se mueve a su carpeta definitiva y queda como pendiente.
            synchronized (LOCK) {
                if (startedAt != resets) throw new IOException("Descarga cancelada");
                File fin = versionDir(ctx, version);
                deleteRecursive(fin);
                if (!dest.renameTo(fin)) throw new IOException("No se pudo instalar el paquete");
                setPending(ctx, version);
            }
            deleteRecursive(tmp);
            JSObject r = new JSObject();
            r.put("version", version);
            call.resolve(r);
        } catch (Throwable t) {
            if (tmp != null) deleteRecursive(tmp);
            fail(call, t);
        }
    }

    @PluginMethod
    public void applyPending(PluginCall call) {
        try {
            Context ctx = getContext();
            JSObject r = new JSObject();
            synchronized (LOCK) {
                SharedPreferences sp = prefs();
                String p = sp.getString("pending", "");
                if (p.isEmpty() || !hasIndex(versionDir(ctx, p))) {
                    r.put("applied", false);
                    call.resolve(r);
                    return;
                }
                // Solo se guarda la ruta: Capacitor la lee en el siguiente arranque en frío.
                // (No se llama a bridge.setServerBasePath: eso recargaría la pantalla en uso.)
                sp.edit().putString("active", p).putBoolean("confirmed", false).putInt("attempts", 0)
                    .putBoolean("timedOut", false).putString("pending", "").commit();
                setCapPath(ctx, versionDir(ctx, p).getAbsolutePath());
                r.put("applied", true);
                r.put("version", p);
            }
            call.resolve(r);
        } catch (Throwable t) {
            fail(call, t);
        }
    }

    @PluginMethod
    public void ready(PluginCall call) {
        try {
            synchronized (LOCK) {
                SharedPreferences sp = prefs();
                String active = sp.getString("active", "");
                if (timeout != null) handler.removeCallbacks(timeout);
                // Solo confirma si esta ejecución es la versión activa (no una anterior con otra pendiente).
                if (!active.isEmpty() && active.equals(running)) {
                    sp.edit().putBoolean("confirmed", true).putString("lastGood", active).putInt("attempts", 0)
                        .putBoolean("timedOut", false).commit();
                    cleanup(getContext(), sp, true);
                }
            }
            call.resolve();
        } catch (Throwable t) {
            fail(call, t);
        }
    }

    @PluginMethod
    public void current(PluginCall call) {
        try {
            Context ctx = getContext();
            PackageInfo pi = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            JSObject r = new JSObject();
            synchronized (LOCK) {
                SharedPreferences sp = prefs();
                String bundled = pi.versionName == null ? "" : pi.versionName;
                r.put("web", running.isEmpty() ? bundled : running);
                r.put("bundled", bundled);
                r.put("active", sp.getString("active", ""));
                r.put("pending", sp.getString("pending", ""));
                r.put("versionCode", (int) PackageInfoCompat.getLongVersionCode(pi));
                JSArray bad = new JSArray();
                for (String b : readBad(sp)) bad.put(b);
                r.put("bad", bad);
            }
            call.resolve(r);
        } catch (Throwable t) {
            fail(call, t);
        }
    }

    @PluginMethod
    public void reset(PluginCall call) {
        try {
            Context ctx = getContext();
            synchronized (LOCK) {
                resets++;
                SharedPreferences sp = prefs();
                // Las carpetas no se borran aquí (la actual podría estar en uso): se limpian al arrancar.
                sp.edit().putString("active", "").putString("pending", "").putString("lastGood", "")
                    .putBoolean("confirmed", true).putInt("attempts", 0).putBoolean("timedOut", false).commit();
                setCapPath(ctx, "");
            }
            call.resolve();
        } catch (Throwable t) {
            fail(call, t);
        }
    }

    // ---------------------------------------------------------------------------------------------
    // Estado
    // ---------------------------------------------------------------------------------------------

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private void setPending(Context ctx, String version) {
        prefs().edit().putString("pending", version).commit();
        cleanup(ctx, prefs(), true);
    }

    private static long[] binaryStamp(Context ctx) throws Exception {
        PackageInfo pi = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
        return new long[] {PackageInfoCompat.getLongVersionCode(pi), pi.lastUpdateTime};
    }

    private static void setCapPath(Context ctx, String path) {
        ctx.getSharedPreferences(CAP_PREFS, Context.MODE_PRIVATE).edit().putString(CAP_SERVER_PATH, path).commit();
    }

    private static Set<String> readBad(SharedPreferences sp) {
        Set<String> s = new HashSet<>();
        for (String v : sp.getString("bad", "").split(",")) if (!v.isEmpty()) s.add(v);
        return s;
    }

    private static String join(Set<String> s) {
        StringBuilder b = new StringBuilder();
        for (String v : s) b.append(b.length() == 0 ? "" : ",").append(v);
        return b.toString();
    }

    /**
     * Borra lo que no se usa y conserva como máximo 2 versiones (pendiente, activa, última buena, en ese orden).
     * En caliente (live) nunca se borra la carpeta que este proceso está sirviendo.
     */
    private static void cleanup(Context ctx, SharedPreferences sp, boolean live) {
        List<String> order = new ArrayList<>();
        for (String k : new String[] {"pending", "active", "lastGood"}) {
            String v = sp.getString(k, "");
            if (!v.isEmpty() && !order.contains(v)) order.add(v);
        }
        Set<String> keep = new HashSet<>(order.subList(0, Math.min(2, order.size())));
        if (live && !running.isEmpty()) keep.add(running);
        File root = otaRoot(ctx);
        File[] kids = root.listFiles();
        if (kids == null) return;
        for (File f : kids) {
            if (f.getName().equals("tmp") && live) continue;
            if (!keep.contains(f.getName())) deleteRecursive(f);
        }
    }

    private static File otaRoot(Context ctx) {
        return new File(ctx.getFilesDir(), "ota");
    }

    private static File versionDir(Context ctx, String version) {
        return new File(otaRoot(ctx), version);
    }

    private static boolean hasIndex(File dir) {
        return new File(dir, "index.html").isFile();
    }

    private static void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.isDirectory() ? f.listFiles() : null;
        if (kids != null) for (File k : kids) deleteRecursive(k);
        f.delete();
    }

    /** Rechaza con código «network» si es un fallo de red (sin conexión, tiempo agotado, TLS) y «invalid» en otro caso. */
    private static void fail(PluginCall call, Throwable t) {
        boolean net = t instanceof java.net.SocketException || t instanceof java.net.UnknownHostException
            || t instanceof java.io.InterruptedIOException || t instanceof javax.net.ssl.SSLException
            || t instanceof java.io.EOFException;
        call.reject(msg(t), net ? "network" : "invalid");
    }

    private static String msg(Throwable t) {
        String m = t.getMessage();
        return m == null ? t.getClass().getSimpleName() : m;
    }

    // ---------------------------------------------------------------------------------------------
    // Red y archivos
    // ---------------------------------------------------------------------------------------------

    /** URL de inicio: https, host permitido, sin credenciales y, en github.com, dentro de las releases del repo. */
    static boolean allowedStart(String s) {
        try {
            URL u = new URL(s);
            if (!hostOk(u)) return false;
            if (u.getHost().equalsIgnoreCase("github.com") && !u.getPath().startsWith(RELEASE_PATH_PREFIX)) return false;
            return !u.getPath().contains("..");
        } catch (Exception e) {
            return false;
        }
    }

    private static boolean hostOk(URL u) {
        return "https".equals(u.getProtocol()) && u.getUserInfo() == null
            && (u.getPort() == -1 || u.getPort() == 443) && HOSTS.contains(u.getHost().toLowerCase(Locale.ROOT));
    }

    /** Abre la URL siguiendo a mano las redirecciones, que solo pueden ir entre los hosts permitidos. */
    private static HttpURLConnection openFollowing(String start) throws IOException {
        String cur = start;
        for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
            URL u = new URL(cur);
            if (!hostOk(u)) throw new IOException("Host no permitido: " + u.getHost());
            HttpURLConnection c = (HttpURLConnection) u.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", "Dominio-OTA");
            c.setRequestProperty("Accept-Encoding", "identity");
            int code = c.getResponseCode();
            if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                String loc = c.getHeaderField("Location");
                c.disconnect();
                if (loc == null) throw new IOException("Redirección sin destino");
                cur = new URL(u, loc).toString();
                continue;
            }
            if (code != 200) {
                c.disconnect();
                throw new IOException("HTTP " + code);
            }
            return c;
        }
        throw new IOException("Demasiadas redirecciones");
    }

    private static byte[] fetchSmall(String url, long max) throws IOException {
        HttpURLConnection c = openFollowing(url);
        try {
            InputStream in = c.getInputStream();
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) {
                bo.write(buf, 0, n);
                if (bo.size() > max) throw new IOException("Respuesta demasiado grande");
            }
            return bo.toByteArray();
        } finally {
            c.disconnect();
        }
    }

    private static void unzipSafely(File zip, File dest) throws IOException {
        String base = dest.getCanonicalPath() + File.separator;
        ZipInputStream zin = new ZipInputStream(new FileInputStream(zip));
        try {
            ZipEntry e;
            int entries = 0;
            long total = 0;
            byte[] buf = new byte[32 * 1024];
            while ((e = zin.getNextEntry()) != null) {
                if (++entries > MAX_ENTRIES) throw new IOException("Demasiados archivos en el paquete");
                String name = e.getName();
                // Zip slip: sin rutas absolutas, sin «..», sin barras invertidas ni letras de unidad.
                if (name.isEmpty() || name.startsWith("/") || name.contains("\\") || name.contains(":")) {
                    throw new IOException("Ruta no permitida en el paquete: " + name);
                }
                for (String part : name.split("/")) {
                    if (part.equals("..")) throw new IOException("Ruta no permitida en el paquete: " + name);
                }
                File out = new File(dest, name);
                String canon = out.getCanonicalPath();
                if (!(canon + File.separator).startsWith(base)) throw new IOException("Ruta fuera del destino: " + name);
                if (e.isDirectory()) {
                    out.mkdirs();
                    continue;
                }
                File parent = out.getParentFile();
                if (parent != null) parent.mkdirs();
                OutputStream os = new FileOutputStream(out);
                try {
                    int n;
                    while ((n = zin.read(buf)) > 0) {
                        total += n;
                        if (total > MAX_UNZIPPED_BYTES) throw new IOException("El paquete descomprimido es demasiado grande");
                        os.write(buf, 0, n);
                    }
                } finally {
                    os.close();
                }
            }
        } finally {
            zin.close();
        }
    }

    private static String hex(byte[] b) {
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format(Locale.ROOT, "%02x", x));
        return s.toString();
    }
}
