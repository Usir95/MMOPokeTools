import type { Berry } from '@/types';

const MIN = 60_000;
const H = 3600_000;

/**
 * Horas tras plantar para el riego, tal como están en el Excel:
 * baya de 16 h → riego a las 4 h, baya de 20 h → riego a las 8 h.
 * Las de 42 h en adelante no vienen en el Excel y no se inventan.
 */
export const WATER_AFTER: Record<number, number> = { 16: 4, 20: 8 };

export interface Plan {
  plantedAt: number;
  /** null cuando esa baya no está en el Excel. */
  waterAt: number | null;
  readyAt: number;
}

export function plan(berry: Berry, plantedAt: number): Plan {
  const after = WATER_AFTER[berry.hours];
  return {
    plantedAt,
    waterAt: after === undefined ? null : plantedAt + after * H,
    readyAt: plantedAt + berry.hours * H,
  };
}

/** "en 3 h 12 min" / "hace 5 min" */
export function relative(ts: number, now = Date.now()): string {
  const diff = ts - now;
  const abs = Math.abs(diff);
  const h = Math.floor(abs / H);
  const m = Math.floor((abs % H) / MIN);
  const body = h > 0 ? `${h} h ${m} min` : `${m} min`;
  return diff >= 0 ? `en ${body}` : `hace ${body}`;
}

export const clock = (ts: number) =>
  new Date(ts).toLocaleString('es-MX', {
    weekday: 'short', day: 'numeric', month: 'short',
    hour: '2-digit', minute: '2-digit',
  });

/** Para <input type="datetime-local">, que no acepta ISO con zona. */
export function toLocalInput(ts: number): string {
  const d = new Date(ts - new Date(ts).getTimezoneOffset() * MIN);
  return d.toISOString().slice(0, 16);
}

export const fromLocalInput = (v: string) => new Date(v).getTime();
