import type { Berry } from '@/types';

const MIN = 60_000;
const H = 3600_000;

/**
 * Horas tras plantar para el riego, tal como están en el Excel:
 * baya de 16 h → riego a las 4 h, baya de 20 h → riego a las 8 h.
 * Las de 42 h en adelante no vienen en el Excel y no se inventan.
 */
export const WATER_AFTER: Record<number, number> = { 16: 4, 20: 8 };

/** Tras la hora de un riego repetido, cuánto tiempo sigue marcado como pendiente. */
export const WATER_WINDOW = 2 * H;

export interface Plan {
  plantedAt: number;
  /**
   * Riego que toca ahora o el siguiente. null cuando no se conoce
   * (baya fuera del Excel) o cuando ya no quedan riegos (waterDone).
   */
  waterAt: number | null;
  /** Todos los riegos con aviso, en orden. */
  waterings: number[];
  /** Posición de waterAt dentro de waterings (para "Riego 2 de 3"). */
  waterIndex: number;
  /** Riego repetido: ya pasaron todos y solo falta cosechar. */
  waterDone: boolean;
  /** Hay que regar en el momento de sembrar. */
  waterOnPlant: boolean;
  readyAt: number;
}

export function plan(berry: Berry, plantedAt: number, now = Date.now()): Plan {
  const readyAt = plantedAt + berry.hours * H;

  if (berry.waterEvery) {
    const first = berry.waterFirst ?? 0;
    const waterings: number[] = [];
    for (let h = first; h < berry.hours; h += berry.waterEvery) {
      if (h > 0) waterings.push(plantedAt + h * H);
    }
    // El primero que aún no se pasa de su ventana es el que toca (o el siguiente).
    const idx = waterings.findIndex((t) => now < t + WATER_WINDOW);
    return {
      plantedAt, readyAt, waterings,
      waterAt: idx === -1 ? null : waterings[idx],
      waterIndex: idx,
      waterDone: idx === -1,
      waterOnPlant: first === 0,
    };
  }

  const after = WATER_AFTER[berry.hours];
  const waterAt = after === undefined ? null : plantedAt + after * H;
  return {
    plantedAt, readyAt, waterAt,
    waterings: waterAt === null ? [] : [waterAt],
    waterIndex: waterAt === null ? -1 : 0,
    waterDone: false,
    waterOnPlant: false,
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
