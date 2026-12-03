import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

type Bundle = {
  makeZip(e: Array<{ name: string; data: Buffer }>): Buffer;
  readZip(b: Buffer): Array<{ name: string; data: Buffer }>;
  validateBundle(m: unknown, z: Buffer | null, app: string): string[];
};
const load = async (): Promise<Bundle> => (await import(/* @vite-ignore */ ['..', '..', 'tools', 'ota', 'bundle.mjs'].join('/').replace('..', '../..'))) as Bundle;

describe('tools/ota/bundle.mjs', () => {
  const mk = (b: Bundle, names: string[]) => {
    const zip = b.makeZip(names.map((n) => ({ name: n, data: Buffer.from(`contenido de ${n}`) })));
    const manifest = { app: 'dominio', version: '1.0.0', nativeMin: 10000, file: 'bundle-1.0.0.zip', sha256: createHash('sha256').update(zip).digest('hex'), size: zip.length, notes: '' };
    return { zip, manifest };
  };
  it('el zip va y viene sin pérdida y es determinista', async () => {
    const b = await load();
    const { zip } = mk(b, ['index.html', 'assets/a.js']);
    expect(b.readZip(zip).map((f) => f.name)).toEqual(['assets/a.js', 'index.html']);
    expect(mk(b, ['index.html', 'assets/a.js']).zip.equals(zip)).toBe(true);
  });
  it('valida un paquete bueno', async () => {
    const b = await load();
    const { zip, manifest } = mk(b, ['index.html']);
    expect(b.validateBundle(manifest, zip, 'dominio')).toEqual([]);
  });
  it('rechaza app distinta, sha256 o tamaño falsos, sin index.html y rutas con ..', async () => {
    const b = await load();
    const { zip, manifest } = mk(b, ['index.html']);
    expect(b.validateBundle(manifest, zip, 'mathroyale').join()).toMatch(/app distinta/);
    expect(b.validateBundle({ ...manifest, sha256: '0'.repeat(64) }, zip, 'dominio').join()).toMatch(/sha256 no coincide/);
    expect(b.validateBundle({ ...manifest, size: manifest.size + 1 }, zip, 'dominio').join()).toMatch(/size no coincide/);
    const sin = mk(b, ['otro.html']);
    expect(b.validateBundle(sin.manifest, sin.zip, 'dominio').join()).toMatch(/index\.html/);
    const slip = mk(b, ['index.html', '../evil.js']);
    expect(b.validateBundle(slip.manifest, slip.zip, 'dominio').join()).toMatch(/ruta peligrosa/);
  });
});
