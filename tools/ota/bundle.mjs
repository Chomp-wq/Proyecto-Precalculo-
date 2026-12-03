#!/usr/bin/env node
/**
 * Empaqueta el `dist/` compilado de una app como paquete de actualización web (OTA).
 *
 *   node tools/ota/bundle.mjs <dominio|mathroyale> [--out <carpeta>] [--dist <carpeta>]
 *   node tools/ota/bundle.mjs --verify <carpeta> <dominio|mathroyale>
 *
 * Genera `bundle-<version>.zip` y `manifest.json` ({ app, version, nativeMin, file, sha256, size, notes }).
 * Solo usa módulos de Node (fs, crypto, zlib): escribe el zip él mismo, determinista y sin el comando `zip`.
 * `version` sale del package.json de la app; `nativeMin` y las notas de respaldo, de su `ota.json`
 * (se sube a mano solo cuando cambia el código nativo).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const APPS = {
  dominio: { dir: ROOT, changelog: join(ROOT, 'CHANGELOG.md') },
  mathroyale: { dir: join(ROOT, 'juego'), changelog: join(ROOT, 'juego', 'CHANGELOG.md') },
};
const SEMVER = /^\d{1,6}\.\d{1,6}\.\d{1,6}(-[0-9A-Za-z.-]{1,32})?$/;
const MAX_BYTES = 150 * 1024 * 1024;

function fail(msg) {
  console.error(`bundle: ${msg}`);
  process.exit(1);
}

// ---- zip (escritor y lector mínimos) ----------------------------------------------------------

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Zip determinista: entradas ordenadas, fecha fija (1980-01-01), deflate. */
export function makeZip(entries) {
  const DOS_TIME = 0;
  const DOS_DATE = (0 << 9) | (1 << 5) | 1;
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of [...entries].sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const nameBuf = Buffer.from(name, 'utf8');
    const deflated = deflateRawSync(data, { level: 9 });
    const useDeflate = deflated.length < data.length;
    const body = useDeflate ? deflated : data;
    const crc = crc32(data);
    const method = useDeflate ? 8 : 0;
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6); // nombres en UTF-8
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(DOS_TIME, 10);
    lh.writeUInt16LE(DOS_DATE, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(body.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    locals.push(lh, nameBuf, body);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(DOS_TIME, 12);
    ch.writeUInt16LE(DOS_DATE, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(body.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt32LE(offset, 42);
    centrals.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + body.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

/** Lee un zip (por el directorio central) y devuelve [{ name, data }], comprobando el CRC. */
export function readZip(buf) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('No es un zip');
  const n = buf.readUInt16LE(e + 10);
  let p = buf.readUInt32LE(e + 16);
  const out = [];
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Directorio central dañado');
    const method = buf.readUInt16LE(p + 10);
    const crc = buf.readUInt32LE(p + 16);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const xlen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const lho = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
    const raw = buf.subarray(start, start + csize);
    const data = method === 8 ? inflateRawSync(raw) : raw;
    if (crc32(data) !== crc) throw new Error(`CRC distinto en ${name}`);
    out.push({ name, data });
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

// ---- validación ------------------------------------------------------------------------------

/** Valida el manifiesto y el paquete (misma regla que usan la app y el plugin nativo). */
export function validateBundle(manifest, zipBuf, app) {
  const errs = [];
  const m = manifest;
  if (!m || typeof m !== 'object') return ['El manifiesto no es un objeto'];
  if (m.app !== app) errs.push(`app distinta: ${m.app} (se esperaba ${app})`);
  if (typeof m.version !== 'string' || !SEMVER.test(m.version)) errs.push('version no es semver');
  if (!Number.isInteger(m.nativeMin) || m.nativeMin < 0) errs.push('nativeMin inválido');
  if (m.file !== `bundle-${m.version}.zip`) errs.push('file no es bundle-<version>.zip');
  if (typeof m.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(m.sha256)) errs.push('sha256 inválido');
  if (!Number.isInteger(m.size) || m.size <= 0 || m.size > MAX_BYTES) errs.push('size inválido');
  if (typeof m.notes !== 'string' || m.notes.length > 4000) errs.push('notes inválidas');
  if (zipBuf) {
    if (createHash('sha256').update(zipBuf).digest('hex') !== m.sha256) errs.push('sha256 no coincide con el zip');
    if (zipBuf.length !== m.size) errs.push('size no coincide con el zip');
    try {
      const files = readZip(zipBuf);
      if (!files.some((f) => f.name === 'index.html')) errs.push('el zip no tiene index.html en la raíz');
      for (const f of files) {
        if (f.name.startsWith('/') || f.name.includes('\\') || f.name.includes(':') || f.name.split('/').includes('..')) {
          errs.push(`ruta peligrosa en el zip: ${f.name}`);
        }
      }
    } catch (e) {
      errs.push(`zip ilegible: ${e.message}`);
    }
  }
  return errs;
}

// ---- utilidades -------------------------------------------------------------------------------

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

function notesFor(changelog, version, fallback) {
  if (existsSync(changelog)) {
    const lines = readFileSync(changelog, 'utf8').split('\n');
    const i = lines.findIndex((l) => l.startsWith(`## [${version}]`));
    if (i >= 0) {
      const body = [];
      for (let j = i + 1; j < lines.length && !lines[j].startsWith('## ['); j++) body.push(lines[j]);
      const text = body.join('\n').trim();
      if (text) return text.slice(0, 600);
    }
  }
  return String(fallback ?? '').slice(0, 600);
}

// ---- principal --------------------------------------------------------------------------------

function main(argv) {
  if (argv[0] === '--verify') {
    const [, dir, app] = argv;
    if (!dir || !APPS[app]) fail('uso: --verify <carpeta> <dominio|mathroyale>');
    const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
    const zip = readFileSync(join(dir, manifest.file));
    const errs = validateBundle(manifest, zip, app);
    if (errs.length) fail(`manifiesto inválido:\n - ${errs.join('\n - ')}`);
    console.log(`OK ${app} ${manifest.version} (${manifest.size} bytes, sha256 ${manifest.sha256.slice(0, 12)}…)`);
    return;
  }
  const app = argv[0];
  if (!APPS[app]) fail('uso: node tools/ota/bundle.mjs <dominio|mathroyale> [--out <carpeta>] [--dist <carpeta>]');
  const opt = (name) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const { dir, changelog } = APPS[app];
  const dist = resolve(opt('--dist') ?? join(dir, 'dist'));
  const outDir = resolve(opt('--out') ?? join(ROOT, 'ota-out', app));

  // Antes de escribir nada: el ota.json local debe ser de esta app.
  const otaPath = join(dir, 'ota.json');
  if (!existsSync(otaPath)) fail(`falta ${relative(ROOT, otaPath)}`);
  const ota = JSON.parse(readFileSync(otaPath, 'utf8'));
  if (ota.app !== app) fail(`${relative(ROOT, otaPath)} es de la app «${ota.app}», no de «${app}»`);
  if (!Number.isInteger(ota.nativeMin) || ota.nativeMin < 0) fail('ota.json: nativeMin debe ser un entero >= 0');
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  if (!SEMVER.test(pkg.version)) fail(`package.json: versión «${pkg.version}» no es semver`);
  if (!existsSync(join(dist, 'index.html'))) fail(`no hay ${dist}/index.html: compila antes con «npx vite build»`);

  const entries = walk(dist).map((p) => ({ name: relative(dist, p).split(sep).join('/'), data: readFileSync(p) }));
  const zip = makeZip(entries);
  if (zip.length > MAX_BYTES) fail('el paquete pasa de 150 MB');
  const file = `bundle-${pkg.version}.zip`;
  const manifest = {
    app,
    version: pkg.version,
    nativeMin: ota.nativeMin,
    file,
    sha256: createHash('sha256').update(zip).digest('hex'),
    size: zip.length,
    notes: notesFor(changelog, pkg.version, ota.notes),
  };
  const errs = validateBundle(manifest, zip, app);
  if (errs.length) fail(`manifiesto inválido:\n - ${errs.join('\n - ')}`);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, file), zip);
  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`OK ${app} ${manifest.version}: ${file} (${zip.length} bytes, ${entries.length} archivos) -> ${outDir}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
