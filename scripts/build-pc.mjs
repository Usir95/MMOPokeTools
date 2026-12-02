// Empaqueta dist/ como PokeTools.exe para Windows (x64) en release/PokeTools-win32-x64.
// Uso: npm run pc:build
import { packager } from '@electron/packager';
import * as ResEdit from 'resedit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const keep = [/^\/package\.json$/, /^\/dist(\/|$)/, /^\/electron(\/|$)/];

if (!fs.existsSync(path.join(root, 'dist', 'index.html'))) {
  console.error('Falta dist/: ejecuta antes "npm run build".');
  process.exit(1);
}

const [outDir] = await packager({
  dir: root,
  name: 'PokeTools',
  executableName: 'PokeTools',
  platform: 'win32',
  arch: 'x64',
  out: path.join(root, 'release'),
  overwrite: true,
  asar: true,
  prune: false,
  appVersion: pkg.version,
  // Solo lo necesario para ejecutar: la web compilada y el arranque de Electron.
  ignore: (p) => p !== '' && !keep.some((re) => re.test(p)),
});

// Solo español e inglés: el resto de idiomas de Chromium sobra.
const locales = path.join(outDir, 'locales');
for (const f of fs.readdirSync(locales)) {
  if (!['es.pak', 'es-419.pak', 'en-US.pak'].includes(f)) fs.rmSync(path.join(locales, f));
}

// Icono y datos del programa en el .exe (sin necesidad de Wine).
const exePath = path.join(outDir, 'PokeTools.exe');
const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath));
const res = ResEdit.NtExecutableResource.from(exe);
const icon = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(root, 'electron', 'icon.ico')));
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
  res.entries, 1, 1033, icon.icons.map((i) => i.data),
);
const [vi] = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
const [major, minor, patch] = String(pkg.version).split('.').map((n) => Number(n) || 0);
vi.setFileVersion(major, minor, patch, 0, 1033);
vi.setProductVersion(major, minor, patch, 0, 1033);
vi.setStringValues({ lang: 1033, codepage: 1200 }, {
  FileDescription: 'PokeTools',
  ProductName: 'PokeTools',
  CompanyName: 'PokeTools',
  OriginalFilename: 'PokeTools.exe',
  InternalName: 'PokeTools',
  LegalCopyright: 'PokeTools',
});
vi.outputToResourceEntries(res.entries);
res.outputResource(exe);
fs.writeFileSync(exePath, Buffer.from(exe.generate()));

console.log(`Listo: ${exePath}`);
