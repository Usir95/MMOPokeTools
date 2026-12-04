import { reactive } from 'vue';
import { PLANT_BY_ID } from '@/data/plants';
import { plan } from '@/lib/timer';
import type { Crop } from '@/types';

/**
 * Pendientes que se muestran como globito rojo en la barra inferior y en Inicio.
 * Se leen de lo que cada módulo ya guarda; no hay datos nuevos.
 */
export const badges = reactive({ cultivos: 0, crianza: 0, revanchas: 0 });

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/** Cultivos listos para cosechar o que ya toca regar. */
function cropAlerts(now: number): number {
  const crops = read<Crop[]>('pokeapp.crops', []);
  if (!Array.isArray(crops)) return 0;
  return crops.filter((crop) => {
    const berry = PLANT_BY_ID.get(crop.berryId);
    if (!berry) return false;
    const s = plan(berry, crop.plantedAt);
    return now >= s.readyAt || (s.waterAt !== null && now >= s.waterAt);
  }).length;
}

/** Proyectos de crianza guardados sin terminar. */
function openProjects(): number {
  const list = read<{ finishedAt?: number | null }[]>('pokeapp.breeding.projects', []);
  return Array.isArray(list) ? list.filter((p) => p && !p.finishedAt).length : 0;
}

/** Combate de Ho-Oh a medias (pasaste del turno 1 y no lo reiniciaste). */
function rematchInProgress(): number {
  const turn = Number(read<number>('pokeapp.hooh.turn', 1));
  return turn > 1 ? 1 : 0;
}

export function refreshBadges(): void {
  badges.cultivos = cropAlerts(Date.now());
  badges.crianza = openProjects();
  badges.revanchas = rematchInProgress();
}

/** Los módulos avisan con este evento cuando cambian algo que afecta a un globito. */
export const BADGES_EVENT = 'pokeapp:badges-changed';
export const notifyBadges = (): void => { window.dispatchEvent(new Event(BADGES_EVENT)); };

export const badgeText = (n: number): string => (n > 9 ? '9+' : String(n));
