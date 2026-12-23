/**
 * Actualizaciones web en vivo (OTA) de Dominio.
 * ---------------------------------------------------------------------------
 * ARCHIVO GENERADO desde tools/ota/liveUpdate.ts.tpl con tools/ota/gen-plugin.sh: no se edita a mano.
 *
 * El estudiante instala el APK una vez; cada versión nueva del código web llega sola cuando hay internet.
 * Sin red (o en el navegador / Vitest) no pasa nada: se usa lo que ya está instalado.
 * Nunca se recarga la pantalla: el paquete descargado se usa en el siguiente arranque en frío.
 *
 * Aquí viven las funciones puras (semver, validación del manifiesto, decisión, frecuencia) y el
 * controlador que une todo con el plugin nativo `LiveUpdate` (LiveUpdatePlugin.java).
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { APP_VERSION as BUILD_VERSION } from '@/config/release';
import { storage } from '@/platform/storage';

// ---------------------------------------------------------------------------------------------
// Configuración y constantes
// ---------------------------------------------------------------------------------------------

export const OTA_APP = 'dominio';
export const OTA_REPO = 'Chomp-wq/Proyecto-Precalculo-';
/** Único par de hosts permitido (las redirecciones de GitHub solo van entre estos dos). */
export const ALLOWED_HOSTS: readonly string[] = ['github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com'];
/** Enlace a la release del APK, para cuando una actualización necesita instalar la app de nuevo. */
export const APK_RELEASE_URL = 'https://github.com/Chomp-wq/Proyecto-Precalculo-/releases/latest';
export const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
export const MAX_BUNDLE_BYTES = 150 * 1024 * 1024;
export const NEEDS_APK_TEXT = 'Hay una versión nueva que requiere instalar la app';
export const READY_TEXT = 'Actualización lista: se aplicará la próxima vez que abras la app';
export const WAITING_WIFI_TEXT =
  'Hay una versión nueva: se descargará cuando tengas Wi-Fi. Si ya lo tienes y sigue igual, toca «Buscar actualizaciones».';

const RELEASE_PREFIX = `/${OTA_REPO}/releases/download/`;
const KEY_AUTO = 'liveUpdate.auto';
const KEY_LAST = 'liveUpdate.lastCheck';
const KEY_WIFI = 'liveUpdate.wifiOnly';
/** Tipos de `navigator.connection` que cuentan como datos móviles o de pago. */
const METERED: readonly string[] = ['cellular', 'bluetooth', 'wimax'];

export function manifestUrlFor(app: string): string {
  return `https://github.com/${OTA_REPO}/releases/download/${app}-ota/manifest.json`;
}

// ---------------------------------------------------------------------------------------------
// Semver
// ---------------------------------------------------------------------------------------------

export interface Semver {
  major: number;
  minor: number;
  patch: number;
  pre: string[];
}

const SEMVER_RE = /^(\d{1,6})\.(\d{1,6})\.(\d{1,6})(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z.-]+)?$/;

export function parseSemver(v: unknown): Semver | null {
  if (typeof v !== 'string' || v.length > 40) return null;
  const m = SEMVER_RE.exec(v);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] ? m[4].split('.') : [] };
}

/** -1, 0 o 1 según el orden de precedencia de semver 2.0 (las versiones previas son menores que la final). */
export function compareSemver(a: string, b: string): number {
  const x = parseSemver(a);
  const y = parseSemver(b);
  if (!x || !y) throw new Error(`Versión inválida: ${!x ? a : b}`);
  for (const k of ['major', 'minor', 'patch'] as const) if (x[k] !== y[k]) return x[k] < y[k] ? -1 : 1;
  if (!x.pre.length || !y.pre.length) return x.pre.length === y.pre.length ? 0 : x.pre.length ? -1 : 1;
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i];
    const q = y.pre[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    if (p === q) continue;
    const pn = /^\d+$/.test(p);
    const qn = /^\d+$/.test(q);
    if (pn && qn) return Number(p) < Number(q) ? -1 : 1;
    if (pn !== qn) return pn ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return 0;
}

// ---------------------------------------------------------------------------------------------
// Seguridad: URLs y manifiesto
// ---------------------------------------------------------------------------------------------

/** Solo HTTPS, solo los dos hosts permitidos, sin credenciales ni puertos raros y, en github.com, solo releases del repo. */
export function isAllowedUrl(raw: unknown): boolean {
  if (typeof raw !== 'string' || raw.length > 600) return false;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return false;
  if (u.port && u.port !== '443') return false;
  if (!ALLOWED_HOSTS.includes(u.hostname.toLowerCase())) return false;
  if (u.pathname.split('/').includes('..') || /%2e%2e/i.test(u.pathname)) return false;
  if (u.hostname.toLowerCase() === 'github.com' && !u.pathname.startsWith(RELEASE_PREFIX)) return false;
  return true;
}

export interface Manifest {
  app: string;
  version: string;
  nativeMin: number;
  file: string;
  sha256: string;
  size: number;
  notes: string;
}

export type ManifestResult = { ok: true; manifest: Manifest } | { ok: false; error: string };

/** Valida un manifiesto recibido; `expectedApp` debe coincidir antes de escribir nada. */
export function validateManifest(raw: unknown, expectedApp: string): ManifestResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'El manifiesto no es un objeto' };
  const m = raw as Record<string, unknown>;
  if (m.app !== expectedApp) return { ok: false, error: 'El manifiesto es de otra app' };
  if (parseSemver(m.version) === null || typeof m.version !== 'string') return { ok: false, error: 'Versión inválida' };
  if (typeof m.nativeMin !== 'number' || !Number.isInteger(m.nativeMin) || m.nativeMin < 0) return { ok: false, error: 'nativeMin inválido' };
  if (typeof m.file !== 'string' || m.file !== `bundle-${m.version}.zip` || !/^bundle-[0-9A-Za-z.-]{1,48}\.zip$/.test(m.file)) {
    return { ok: false, error: 'Nombre de archivo inválido' };
  }
  if (typeof m.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(m.sha256)) return { ok: false, error: 'sha256 inválido' };
  if (typeof m.size !== 'number' || !Number.isInteger(m.size) || m.size <= 0 || m.size > MAX_BUNDLE_BYTES) return { ok: false, error: 'Tamaño inválido' };
  if (m.notes !== undefined && (typeof m.notes !== 'string' || m.notes.length > 4000)) return { ok: false, error: 'Notas inválidas' };
  return {
    ok: true,
    manifest: {
      app: m.app,
      version: m.version,
      nativeMin: m.nativeMin,
      file: m.file,
      sha256: m.sha256,
      size: m.size,
      notes: typeof m.notes === 'string' ? m.notes : '',
    },
  };
}

/** URL del paquete: misma release que el manifiesto. */
export function bundleUrl(app: string, m: Manifest): string {
  return `https://github.com/${OTA_REPO}/releases/download/${app}-ota/${m.file}`;
}

// ---------------------------------------------------------------------------------------------
// Decisión y frecuencia
// ---------------------------------------------------------------------------------------------

export type Decision =
  | { action: 'download' }
  | { action: 'needs-apk'; message: string; url: string }
  | { action: 'none'; reason: 'up-to-date' | 'blocked' | 'already-pending' };

export interface DecideInput {
  manifest: Manifest;
  /** Versión web que corre ahora. */
  current: string;
  /** `versionCode` del APK instalado. */
  versionCode: number;
  /** Versiones que fallaron antes y no se vuelven a bajar. */
  bad?: readonly string[];
  /** Versión ya descargada y esperando el siguiente arranque. */
  pending?: string;
  apkUrl?: string;
}

export function decide(i: DecideInput): Decision {
  if (compareSemver(i.manifest.version, i.current) <= 0) return { action: 'none', reason: 'up-to-date' };
  if (i.bad?.includes(i.manifest.version)) return { action: 'none', reason: 'blocked' };
  if (i.manifest.nativeMin > i.versionCode) {
    return { action: 'needs-apk', message: NEEDS_APK_TEXT, url: i.apkUrl ?? APK_RELEASE_URL };
  }
  if (i.pending && compareSemver(i.pending, i.manifest.version) >= 0) return { action: 'none', reason: 'already-pending' };
  return { action: 'download' };
}

/** ¿Toca buscar? Como máximo cada 6 h. Una marca en el futuro (reloj movido) cuenta como vencida. */
export function shouldCheck(lastCheck: number | null | undefined, now: number, intervalMs = CHECK_INTERVAL_MS): boolean {
  if (typeof lastCheck !== 'number' || !Number.isFinite(lastCheck)) return true;
  if (lastCheck > now) return true;
  return now - lastCheck >= intervalMs;
}

// ---------------------------------------------------------------------------------------------
// Plugin nativo
// ---------------------------------------------------------------------------------------------

export interface NativeCurrent {
  web: string;
  bundled: string;
  active: string;
  pending: string;
  versionCode: number;
  bad: string[];
}

export interface NativeLiveUpdate {
  check(o: { manifestUrl: string }): Promise<Record<string, unknown>>;
  download(o: { url: string; version: string; sha256: string; size: number; app: string }): Promise<{ version: string }>;
  applyPending(): Promise<{ applied: boolean; version?: string }>;
  ready(): Promise<void>;
  current(): Promise<NativeCurrent>;
  reset(): Promise<void>;
  addListener(event: 'progress', cb: (e: { pct: number }) => void): Promise<PluginListenerHandle>;
}

const nativePlugin = registerPlugin<NativeLiveUpdate>('LiveUpdate');

export function nativeAvailable(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LiveUpdate');
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------------------------
// Controlador
// ---------------------------------------------------------------------------------------------

export type UpdateStatus =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'uptodate' }
  | { kind: 'downloading'; pct: number }
  | { kind: 'waiting-wifi'; version: string }
  | { kind: 'ready'; version: string }
  | { kind: 'needs-apk'; version: string; url: string }
  | { kind: 'offline' }
  | { kind: 'error'; message: string };

export interface LiveUpdateState {
  /** ¿Hay plugin nativo? En la web y en Vitest no. */
  supported: boolean;
  auto: boolean;
  /**
   * Descargar solo con Wi-Fi (apagado por omisión). Si el sistema no dice qué red hay, la búsqueda automática
   * no descarga (podrían ser datos móviles); el botón «Buscar actualizaciones» sí.
   */
  wifiOnly: boolean;
  /** Versión nueva encontrada en la última búsqueda (null si no hay). `size` en bytes. */
  info: { version: string; size: number; notes: string } | null;
  /** Versión web instalada. */
  installed: string;
  status: UpdateStatus;
}

export interface KeyValue {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

export interface LiveUpdateOptions {
  app: string;
  /** Versión del código que corre (la del build), por si no hay plugin. */
  buildVersion: string;
  plugin: NativeLiveUpdate | null;
  storage: KeyValue;
  now?: () => number;
  manifestUrl?: string;
  apkUrl?: string;
  /** Tipo de red actual; por omisión, `navigator.connection.type`. */
  connection?: () => string | undefined;
}

export interface LiveUpdate {
  getState(): LiveUpdateState;
  subscribe(fn: (s: LiveUpdateState) => void): () => void;
  init(): Promise<void>;
  /** Confirma al nativo que esta versión arrancó bien (llamar tras pintar la primera pantalla). */
  markReady(): Promise<void>;
  /** Búsqueda automática: respeta el interruptor y el límite de 6 h. */
  autoCheck(): Promise<void>;
  /** Búsqueda manual (botón de Ajustes): ignora el límite. */
  checkNow(): Promise<void>;
  setAuto(on: boolean): Promise<void>;
  setWifiOnly(on: boolean): Promise<void>;
}

function connectionType(): string | undefined {
  return typeof navigator === 'undefined' ? undefined : (navigator as { connection?: { type?: string } }).connection?.type;
}

export function createLiveUpdate(o: LiveUpdateOptions): LiveUpdate {
  const now = o.now ?? (() => Date.now());
  const manifestUrl = o.manifestUrl ?? manifestUrlFor(o.app);
  const plugin = o.plugin;
  const connection = o.connection ?? connectionType;
  let state: LiveUpdateState = { supported: plugin !== null, auto: true, wifiOnly: false, info: null, installed: o.buildVersion, status: { kind: 'idle' } };
  const subs = new Set<(s: LiveUpdateState) => void>();
  let busy = false;
  let readySent = false;
  let versionCode = 0;
  let bad: string[] = [];
  let pending = '';

  const set = (p: Partial<LiveUpdateState>) => {
    state = { ...state, ...p };
    subs.forEach((f) => f(state));
  };

  /** Guardar una preferencia nunca tumba la actualización. */
  const save = async (key: string, value: string) => {
    try {
      await o.storage.set(key, value);
    } catch {
      /* se queda para esta sesión */
    }
  };

  async function refreshCurrent(): Promise<void> {
    if (!plugin) return;
    const c = await plugin.current();
    versionCode = c.versionCode;
    bad = Array.isArray(c.bad) ? c.bad : [];
    pending = c.pending || '';
    if (c.web && parseSemver(c.web)) set({ installed: c.web });
  }

  /** ¿Con «solo Wi-Fi» hay que esperar? `manual`: la persona tocó el botón. */
  function mustWait(manual: boolean): boolean {
    if (!state.wifiOnly) return false;
    const type = connection();
    if (type === undefined || type === 'unknown') return !manual;
    return METERED.includes(type);
  }

  async function run(manual: boolean): Promise<void> {
    if (!plugin || busy) return;
    busy = true;
    let handle: PluginListenerHandle | null = null;
    try {
      set({ status: { kind: 'checking' } });
      await refreshCurrent();
      const raw = await plugin.check({ manifestUrl });
      const v = validateManifest(raw, o.app);
      if (!v.ok) {
        set({ status: { kind: 'error', message: v.error } });
        return;
      }
      const m = v.manifest;
      const d = decide({ manifest: m, current: state.installed, versionCode, bad: raw.blocked === true ? [...bad, m.version] : bad, pending, apkUrl: o.apkUrl });
      set({ info: d.action === 'none' && d.reason !== 'already-pending' ? null : { version: m.version, size: m.size, notes: m.notes } });
      // Sin marca de búsqueda al esperar Wi-Fi: se vuelve a intentar en la siguiente oportunidad.
      if (d.action === 'download' && mustWait(manual)) {
        set({ status: { kind: 'waiting-wifi', version: m.version } });
        return;
      }
      void save(KEY_LAST, String(now()));
      if (d.action === 'needs-apk') {
        set({ status: { kind: 'needs-apk', version: m.version, url: d.url } });
        return;
      }
      if (d.action === 'none') {
        set({ status: d.reason === 'already-pending' ? { kind: 'ready', version: pending } : { kind: 'uptodate' } });
        return;
      }
      const url = bundleUrl(o.app, m);
      if (!isAllowedUrl(url)) {
        set({ status: { kind: 'error', message: 'URL de descarga no permitida' } });
        return;
      }
      set({ status: { kind: 'downloading', pct: 0 } });
      handle = await plugin.addListener('progress', (e) => set({ status: { kind: 'downloading', pct: Math.max(0, Math.min(100, Math.round(e.pct))) } }));
      await plugin.download({ url, version: m.version, sha256: m.sha256, size: m.size, app: o.app });
      const r = await plugin.applyPending();
      if (r.applied) {
        pending = '';
        set({ status: { kind: 'ready', version: r.version ?? m.version } });
      } else {
        set({ status: { kind: 'error', message: 'No se pudo preparar la actualización' } });
      }
    } catch (e) {
      const err = e as { code?: string; message?: string };
      const offline = err?.code === 'network' || (typeof navigator !== 'undefined' && navigator.onLine === false);
      set({ status: offline ? { kind: 'offline' } : { kind: 'error', message: err?.message || 'No se pudo actualizar' } });
    } finally {
      try {
        await handle?.remove();
      } catch {
        /* se ignora */
      }
      busy = false;
    }
  }

  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    async init() {
      if (!plugin) return;
      try {
        const a = await o.storage.get(KEY_AUTO);
        set({ auto: a !== '0', wifiOnly: (await o.storage.get(KEY_WIFI)) === '1' });
        await refreshCurrent();
        if (pending) set({ status: { kind: 'ready', version: pending } });
      } catch {
        /* sin estado: se usan los valores por omisión */
      }
    },
    async markReady() {
      if (!plugin || readySent) return;
      readySent = true;
      try {
        await plugin.ready();
      } catch {
        readySent = false;
      }
    },
    async autoCheck() {
      if (!plugin || !state.auto || busy) return;
      let last: number | null = null;
      try {
        const raw = await o.storage.get(KEY_LAST);
        last = raw === null ? null : Number(raw);
      } catch {
        /* sin marca: toca buscar */
      }
      if (!shouldCheck(last, now())) return;
      await run(false);
    },
    checkNow: () => run(true),
    async setAuto(on) {
      set({ auto: on });
      await save(KEY_AUTO, on ? '1' : '0');
    },
    async setWifiOnly(on) {
      set({ wifiOnly: on });
      await save(KEY_WIFI, on ? '1' : '0');
      if (!on && state.status.kind === 'waiting-wifi') void run(false);
    },
  };
}

/** Instancia única de la app (inerte si no hay plugin nativo). */
export const liveUpdate: LiveUpdate = createLiveUpdate({
  app: OTA_APP,
  buildVersion: BUILD_VERSION,
  plugin: nativeAvailable() ? nativePlugin : null,
  storage,
});
