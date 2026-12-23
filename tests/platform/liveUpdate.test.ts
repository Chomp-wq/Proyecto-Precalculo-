import { describe, expect, it, vi } from 'vitest';
import {
  ALLOWED_HOSTS,
  CHECK_INTERVAL_MS,
  NEEDS_APK_TEXT,
  OTA_APP,
  WAITING_WIFI_TEXT,
  bundleUrl,
  compareSemver,
  createLiveUpdate,
  decide,
  isAllowedUrl,
  liveUpdate,
  manifestUrlFor,
  parseSemver,
  shouldCheck,
  validateManifest,
  type Manifest,
  type NativeCurrent,
  type NativeLiveUpdate,
} from '@/platform/liveUpdate';

const SHA = 'a'.repeat(64);
const man = (o: Partial<Manifest> = {}): Manifest => ({
  app: OTA_APP,
  version: '1.2.0',
  nativeMin: 10000,
  file: `bundle-${o.version ?? '1.2.0'}.zip`,
  sha256: SHA,
  size: 1234,
  notes: 'x',
  ...o,
});

describe('semver', () => {
  it('lee versiones válidas e inválidas', () => {
    expect(parseSemver('1.2.3')).toMatchObject({ major: 1, minor: 2, patch: 3, pre: [] });
    expect(parseSemver('1.2.3-beta.1')?.pre).toEqual(['beta', '1']);
    for (const bad of ['1.2', 'v1.2.3', '1.2.3.4', '', 'a.b.c', '01.2.x', null, 5]) expect(parseSemver(bad)).toBeNull();
  });
  it('compara numéricamente, no como texto', () => {
    expect(compareSemver('1.10.0', '1.9.9')).toBe(1);
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
    expect(compareSemver('0.9.9', '1.0.0')).toBe(-1);
    expect(compareSemver('2.0.0', '1.99.99')).toBe(1);
  });
  it('las versiones previas son menores que la final', () => {
    expect(compareSemver('1.0.0-beta', '1.0.0')).toBe(-1);
    expect(compareSemver('1.0.0-beta.2', '1.0.0-beta.11')).toBe(-1);
    expect(compareSemver('1.0.0-alpha', '1.0.0-beta')).toBe(-1);
    expect(compareSemver('1.0.0-1', '1.0.0-alpha')).toBe(-1);
  });
  it('lanza con versiones inválidas', () => {
    expect(() => compareSemver('x', '1.0.0')).toThrow();
  });
});

describe('URLs permitidas', () => {
  const rel = 'https://github.com/Chomp-wq/Proyecto-Precalculo-/releases/download/';
  it('acepta las releases del repo y objects.githubusercontent.com', () => {
    expect(isAllowedUrl(manifestUrlFor(OTA_APP))).toBe(true);
    expect(isAllowedUrl(`${rel}${OTA_APP}-ota/bundle-1.0.0.zip`)).toBe(true);
    expect(isAllowedUrl('https://objects.githubusercontent.com/github-production-release-asset/abc?x=1')).toBe(true);
    expect(ALLOWED_HOSTS).toEqual(['github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com']);
  });
  it('rechaza http, otros hosts, subdominios parecidos, credenciales y puertos', () => {
    const bad = [
      'http://github.com/Chomp-wq/Proyecto-Precalculo-/releases/download/x/manifest.json',
      'https://evil.com/Chomp-wq/Proyecto-Precalculo-/releases/download/x/manifest.json',
      'https://github.com.evil.com/Chomp-wq/Proyecto-Precalculo-/releases/download/x/m.json',
      'https://raw.githubusercontent.com/Chomp-wq/Proyecto-Precalculo-/main/m.json',
      'https://user:pw@github.com/Chomp-wq/Proyecto-Precalculo-/releases/download/x/m.json',
      'https://github.com:8443/Chomp-wq/Proyecto-Precalculo-/releases/download/x/m.json',
      'https://github.com/otro/repo/releases/download/x/m.json',
      `${rel}x/../../../evil`,
      'ftp://github.com/x',
      'file:///etc/passwd',
      'javascript:alert(1)',
      'no es url',
      '',
      42,
      null,
    ];
    for (const u of bad) expect(isAllowedUrl(u), String(u)).toBe(false);
  });
});

describe('validateManifest', () => {
  it('acepta un manifiesto bien formado', () => {
    const r = validateManifest(man(), OTA_APP);
    expect(r.ok).toBe(true);
  });
  it('rechaza otra app', () => {
    const r = validateManifest(man({ app: 'otra' }), OTA_APP);
    expect(r).toEqual({ ok: false, error: 'El manifiesto es de otra app' });
  });
  it('rechaza campos inválidos', () => {
    const cases: Array<Record<string, unknown>> = [
      { version: '1.2' },
      { nativeMin: -1 },
      { nativeMin: 1.5 },
      { nativeMin: '1' },
      { file: '../bundle-1.2.0.zip' },
      { file: 'bundle-9.9.9.zip' },
      { sha256: 'abc' },
      { sha256: 'A'.repeat(64) },
      { size: 0 },
      { size: 200 * 1024 * 1024 },
      { size: 1.5 },
      { notes: 5 },
    ];
    for (const c of cases) expect(validateManifest({ ...man(), ...c }, OTA_APP).ok, JSON.stringify(c)).toBe(false);
    for (const x of [null, 'x', 7, [], undefined]) expect(validateManifest(x, OTA_APP).ok).toBe(false);
  });
  it('las notas son opcionales', () => {
    const { notes: _n, ...sin } = man();
    const r = validateManifest(sin, OTA_APP);
    expect(r.ok && r.manifest.notes).toBe('');
  });
  it('la URL del paquete sale de la release de la app y es permitida', () => {
    expect(isAllowedUrl(bundleUrl(OTA_APP, man()))).toBe(true);
  });
});

describe('decide', () => {
  const base = { current: '1.0.0', versionCode: 10000 };
  it('descarga si es más nuevo y el APK alcanza', () => {
    expect(decide({ ...base, manifest: man({ version: '1.0.1' }) })).toEqual({ action: 'download' });
    expect(decide({ ...base, manifest: man({ version: '1.0.1', nativeMin: 10000 }) }).action).toBe('download');
  });
  it('avisa si necesita un APK más nuevo', () => {
    const d = decide({ ...base, manifest: man({ version: '1.1.0', nativeMin: 10100 }) });
    expect(d.action).toBe('needs-apk');
    if (d.action === 'needs-apk') {
      expect(d.message).toBe(NEEDS_APK_TEXT);
      expect(d.message).toBe('Hay una versión nueva que requiere instalar la app');
      expect(d.url.startsWith('https://github.com/Chomp-wq/Proyecto-Precalculo-/releases')).toBe(true);
    }
  });
  it('no hace nada si es igual, más vieja, mala o ya está pendiente', () => {
    expect(decide({ ...base, manifest: man({ version: '1.0.0' }) })).toEqual({ action: 'none', reason: 'up-to-date' });
    expect(decide({ ...base, manifest: man({ version: '0.9.0' }) })).toEqual({ action: 'none', reason: 'up-to-date' });
    expect(decide({ ...base, manifest: man({ version: '1.0.1' }), bad: ['1.0.1'] })).toEqual({ action: 'none', reason: 'blocked' });
    expect(decide({ ...base, manifest: man({ version: '1.0.1' }), pending: '1.0.1' })).toEqual({ action: 'none', reason: 'already-pending' });
  });
  it('una versión más nueva que la pendiente sí se descarga', () => {
    expect(decide({ ...base, manifest: man({ version: '1.0.2' }), pending: '1.0.1' }).action).toBe('download');
  });
});

describe('frecuencia', () => {
  const t = 1_700_000_000_000;
  it('busca si nunca buscó y no repite antes de 6 h', () => {
    expect(CHECK_INTERVAL_MS).toBe(6 * 3600_000);
    expect(shouldCheck(null, t)).toBe(true);
    expect(shouldCheck(undefined, t)).toBe(true);
    expect(shouldCheck(NaN, t)).toBe(true);
    expect(shouldCheck(t - 1000, t)).toBe(false);
    expect(shouldCheck(t - CHECK_INTERVAL_MS + 1, t)).toBe(false);
    expect(shouldCheck(t - CHECK_INTERVAL_MS, t)).toBe(true);
  });
  it('una marca en el futuro (reloj movido) cuenta como vencida', () => {
    expect(shouldCheck(t + 10 * 3600_000, t)).toBe(true);
  });
});

function fakeStorage(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { m, get: async (k: string) => m.get(k) ?? null, set: async (k: string, v: string) => void m.set(k, v) };
}

function fakePlugin(over: Partial<NativeLiveUpdate> & { manifest?: unknown; cur?: Partial<NativeCurrent> } = {}) {
  const calls: string[] = [];
  const p: NativeLiveUpdate = {
    check: async () => {
      calls.push('check');
      return (over.manifest ?? man({ version: '1.0.1' })) as Record<string, unknown>;
    },
    download: async (o) => {
      calls.push(`download:${o.version}`);
      return { version: o.version };
    },
    applyPending: async () => {
      calls.push('apply');
      return { applied: true, version: '1.0.1' };
    },
    ready: async () => void calls.push('ready'),
    current: async () => ({ web: '1.0.0', bundled: '1.0.0', active: '', pending: '', versionCode: 10000, bad: [], ...over.cur }),
    reset: async () => {},
    addListener: async () => ({ remove: async () => {} }),
    ...over,
  };
  return { p, calls };
}

describe('controlador', () => {
  it('en la web (sin plugin) no hace nada', async () => {
    const st = fakeStorage();
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: null, storage: st });
    await lu.init();
    await lu.markReady();
    await lu.autoCheck();
    await lu.checkNow();
    expect(lu.getState().supported).toBe(false);
    expect(lu.getState().status.kind).toBe('idle');
    expect(st.m.size).toBe(0);
  });
  it('la instancia global es inerte en Vitest', async () => {
    expect(liveUpdate.getState().supported).toBe(false);
    await liveUpdate.autoCheck();
    expect(liveUpdate.getState().status.kind).toBe('idle');
  });
  it('descarga, aplica en el siguiente arranque y queda «lista»', async () => {
    const { p, calls } = fakePlugin();
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: fakeStorage(), now: () => 5 });
    await lu.init();
    await lu.checkNow();
    expect(calls).toEqual(['check', 'download:1.0.1', 'apply']);
    expect(lu.getState().status).toEqual({ kind: 'ready', version: '1.0.1' });
  });
  it('al día: no descarga', async () => {
    const { p, calls } = fakePlugin({ manifest: man({ version: '1.0.0' }) });
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: fakeStorage() });
    await lu.checkNow();
    expect(calls).toEqual(['check']);
    expect(lu.getState().status.kind).toBe('uptodate');
  });
  it('necesita APK nuevo: avisa y no descarga', async () => {
    const { p, calls } = fakePlugin({ manifest: man({ version: '1.1.0', nativeMin: 10100 }) });
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: fakeStorage() });
    await lu.checkNow();
    expect(calls).toEqual(['check']);
    expect(lu.getState().status.kind).toBe('needs-apk');
  });
  it('rechaza un manifiesto de otra app sin descargar', async () => {
    const { p, calls } = fakePlugin({ manifest: man({ app: 'otra', version: '9.0.0' }) });
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: fakeStorage() });
    await lu.checkNow();
    expect(calls).toEqual(['check']);
    expect(lu.getState().status.kind).toBe('error');
  });
  it('una versión bloqueada por el nativo no se baja', async () => {
    const { p, calls } = fakePlugin({ manifest: { ...man({ version: '1.0.1' }), blocked: true } });
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: fakeStorage() });
    await lu.checkNow();
    expect(calls).toEqual(['check']);
  });
  it('sin red: estado «sin conexión»', async () => {
    const { p } = fakePlugin({ check: async () => Promise.reject(Object.assign(new Error('x'), { code: 'network' })) });
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: fakeStorage() });
    await lu.checkNow();
    expect(lu.getState().status.kind).toBe('offline');
  });
  it('la búsqueda automática respeta las 6 h y el interruptor', async () => {
    let now = 1_000_000;
    const { p, calls } = fakePlugin({ manifest: man({ version: '1.0.0' }) });
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: fakeStorage(), now: () => now });
    await lu.init();
    await lu.autoCheck();
    await lu.autoCheck();
    expect(calls.filter((c) => c === 'check')).toHaveLength(1);
    now += CHECK_INTERVAL_MS;
    await lu.autoCheck();
    expect(calls.filter((c) => c === 'check')).toHaveLength(2);
    await lu.setAuto(false);
    now += 10 * CHECK_INTERVAL_MS;
    await lu.autoCheck();
    expect(calls.filter((c) => c === 'check')).toHaveLength(2);
    await lu.checkNow(); // manual: ignora el interruptor y el límite
    expect(calls.filter((c) => c === 'check')).toHaveLength(3);
  });
  it('el interruptor se recuerda y está activado por omisión', async () => {
    const st = fakeStorage();
    const a = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: fakePlugin().p, storage: st });
    await a.init();
    expect(a.getState().auto).toBe(true);
    await a.setAuto(false);
    const b = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: fakePlugin().p, storage: st });
    await b.init();
    expect(b.getState().auto).toBe(false);
  });
  it('markReady llama al nativo una sola vez', async () => {
    const { p, calls } = fakePlugin();
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: fakeStorage() });
    await lu.markReady();
    await lu.markReady();
    expect(calls).toEqual(['ready']);
  });
  it('una actualización pendiente al abrir se muestra como lista', async () => {
    const { p } = fakePlugin({ cur: { pending: '1.0.3' } });
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: fakeStorage() });
    await lu.init();
    expect(lu.getState().status).toEqual({ kind: 'ready', version: '1.0.3' });
  });
});

describe('solo con Wi-Fi e información de la versión', () => {
  const make = (net: () => string | undefined, st = fakeStorage()) => {
    const { p, calls } = fakePlugin({ manifest: man({ version: '1.0.1', size: 2048, notes: 'Mejoras' }) });
    const lu = createLiveUpdate({ app: OTA_APP, buildVersion: '1.0.0', plugin: p, storage: st, connection: net, now: () => 5 });
    return { lu, calls, st };
  };

  it('apagado por omisión: descarga aun con datos móviles y expone la versión encontrada', async () => {
    const { lu, calls } = make(() => 'cellular');
    await lu.init();
    expect(lu.getState().wifiOnly).toBe(false);
    expect(lu.getState().info).toBeNull();
    await lu.checkNow();
    expect(calls).toContain('download:1.0.1');
    expect(lu.getState().info).toEqual({ version: '1.0.1', size: 2048, notes: 'Mejoras' });
  });

  it('encendido y con datos móviles: avisa, no descarga y vuelve a intentar sin esperar 6 h', async () => {
    let net = 'cellular';
    const { lu, calls } = make(() => net);
    await lu.init();
    await lu.setWifiOnly(true);
    await lu.autoCheck();
    expect(calls).toEqual(['check']);
    expect(lu.getState().status).toEqual({ kind: 'waiting-wifi', version: '1.0.1' });
    expect(lu.getState().info?.version).toBe('1.0.1');
    net = 'wifi';
    await lu.autoCheck();
    expect(calls).toContain('download:1.0.1');
  });

  it('sin navigator.connection descarga; el ajuste se recuerda', async () => {
    const st = fakeStorage();
    const a = make(() => undefined, st);
    await a.lu.init();
    await a.lu.setWifiOnly(true);
    await a.lu.checkNow();
    expect(a.calls).toContain('download:1.0.1');
    const b = make(() => 'wifi', st);
    await b.lu.init();
    expect(b.lu.getState().wifiOnly).toBe(true);
  });

  it.each([undefined, 'unknown'])('red %s con «solo Wi-Fi»: sola no gasta datos; con el botón sí descarga', async (net) => {
    const { lu, calls } = make(() => net);
    await lu.init();
    await lu.setWifiOnly(true);
    await lu.autoCheck();
    expect(calls).toEqual(['check']);
    expect(lu.getState().status).toEqual({ kind: 'waiting-wifi', version: '1.0.1' });
    expect(WAITING_WIFI_TEXT).toContain('Buscar actualizaciones');
    await lu.checkNow();
    expect(calls).toContain('download:1.0.1');
  });

  it('al apagarlo mientras esperaba, descarga', async () => {
    const { lu, calls } = make(() => 'cellular');
    await lu.setWifiOnly(true);
    await lu.checkNow();
    await lu.setWifiOnly(false);
    await vi.waitFor(() => expect(calls).toContain('download:1.0.1'));
  });

  it('un almacenamiento que falla no deja errores sin atrapar', async () => {
    const st = fakeStorage();
    st.set = async () => Promise.reject(new Error('lleno'));
    const { lu } = make(() => 'wifi', st);
    await expect(lu.setAuto(false)).resolves.toBeUndefined();
    await expect(lu.setWifiOnly(true)).resolves.toBeUndefined();
    await lu.checkNow();
    expect(lu.getState().status.kind).toBe('ready');
  });
});
