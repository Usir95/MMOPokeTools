import { Capacitor } from '@capacitor/core';

/**
 * Respaldo de todo lo que la app guarda en este dispositivo (cultivos, crianza,
 * equipo, revanchas, ajustes). Se exporta a un archivo JSON y se puede importar
 * en otro dispositivo, reemplazando todo o combinando con lo que ya hay.
 */

const PREFIXES = ['pokeapp.', 'poketools.'];
const APP = 'PokeTools';
const VERSION = 1;

export interface BackupFile {
  app: typeof APP;
  version: number;
  exportedAt: string;
  /** Clave de localStorage → valor tal cual está guardado. */
  data: Record<string, string>;
}

export interface BackupSummary {
  crops: number;
  projects: number;
  team: number;
  keys: number;
  exportedAt: string;
}

const ours = (key: string) => PREFIXES.some((p) => key.startsWith(p));

function collect(): Record<string, string> {
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !ours(key)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) data[key] = value;
  }
  return data;
}

function count(data: Record<string, string>, key: string): number {
  try {
    const v = JSON.parse(data[key] ?? '[]');
    return Array.isArray(v) ? v.length : 0;
  } catch {
    return 0;
  }
}

export function summarize(file: BackupFile): BackupSummary {
  return {
    crops: count(file.data, 'pokeapp.crops'),
    projects: count(file.data, 'pokeapp.breeding.projects'),
    team: count(file.data, 'poketools.team'),
    keys: Object.keys(file.data).length,
    exportedAt: file.exportedAt,
  };
}

const today = () => new Date().toISOString().slice(0, 10);

/** Crea el archivo y lo entrega: en Android con el menú de compartir, en PC como descarga. */
export async function exportBackup(): Promise<void> {
  const file: BackupFile = { app: APP, version: VERSION, exportedAt: new Date().toISOString(), data: collect() };
  const json = JSON.stringify(file, null, 2);
  const name = `poketools-respaldo-${today()}.json`;

  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const saved = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: 'Respaldo de PokeTools', files: [saved.uri], dialogTitle: 'Guardar o enviar el respaldo' });
    return;
  }

  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Lee y valida un archivo de respaldo. Lanza un Error con un mensaje para mostrar. */
export async function readBackup(file: File): Promise<BackupFile> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('Ese archivo no es un respaldo de PokeTools.');
  }
  const b = parsed as Partial<BackupFile>;
  if (!b || b.app !== APP || typeof b.data !== 'object' || b.data === null) {
    throw new Error('Ese archivo no es un respaldo de PokeTools.');
  }
  if ((b.version ?? 0) > VERSION) {
    throw new Error('El respaldo es de una versión más nueva de la app. Actualízala primero.');
  }
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.data)) {
    if (ours(k) && typeof v === 'string') data[k] = v;
  }
  return { app: APP, version: b.version ?? VERSION, exportedAt: b.exportedAt ?? '', data };
}

/** Une dos listas de objetos con id: conserva los actuales y agrega los nuevos. */
function mergeLists(current: string, incoming: string): string | null {
  try {
    const a = JSON.parse(current);
    const b = JSON.parse(incoming);
    if (!Array.isArray(a) || !Array.isArray(b)) return null;
    const withId = (x: unknown) => x && typeof x === 'object' && 'id' in (x as object);
    if (!a.every(withId) || !b.every(withId)) return null;
    const ids = new Set(a.map((x: { id: unknown }) => String(x.id)));
    return JSON.stringify([...a, ...b.filter((x: { id: unknown }) => !ids.has(String(x.id)))]);
  } catch {
    return null;
  }
}

/**
 * replace: borra lo de este dispositivo y deja exactamente lo del respaldo.
 * merge: listas (cultivos, proyectos…) se unen sin duplicar; lo demás solo se
 * toma del respaldo si aquí no existe.
 */
export function applyBackup(file: BackupFile, mode: 'replace' | 'merge'): void {
  if (mode === 'replace') {
    Object.keys(collect()).forEach((k) => localStorage.removeItem(k));
    for (const [k, v] of Object.entries(file.data)) localStorage.setItem(k, v);
    return;
  }
  for (const [k, v] of Object.entries(file.data)) {
    const current = localStorage.getItem(k);
    if (current === null) {
      localStorage.setItem(k, v);
      continue;
    }
    const merged = mergeLists(current, v);
    if (merged !== null) localStorage.setItem(k, merged);
  }
}
