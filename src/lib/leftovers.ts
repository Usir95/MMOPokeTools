import type { Berry, Flavor, Seed } from '@/types';
import { seedOptions } from './seeds';

/** Clave de almacén de semillas: `picante`, `picante_muy`, … */
export type SeedKey = string;
export const seedKey = (flavor: Flavor, muy: boolean): SeedKey => (muy ? `${flavor}_muy` : flavor);
export const keyOf = (s: Seed) => seedKey(s.flavor, s.muy);

export type SeedStock = Partial<Record<SeedKey, number>>;

export interface Leftovers {
  /** Combinación elegida por dar más parcelas con lo que hay. */
  option: Seed[];
  /** Parcelas que se pueden plantar de verdad. */
  plots: number;
  /** Parcelas objetivo que no se alcanzan por falta de semillas. */
  missing: number;
  used: SeedStock;
  leftover: SeedStock;
  /** Semilla que corta el cultivo. */
  limiting: SeedKey | null;
  harvestMin: number;
  harvestMax: number;
}

/**
 * Cuántas parcelas salen con las semillas que tienes y qué sobra.
 * Prueba todas las combinaciones válidas de la baya y se queda con la que más parcelas da.
 */
export function leftovers(berry: Berry, targetPlots: number, stock: SeedStock): Leftovers {
  const options = seedOptions(berry.flavors);
  let best: Leftovers | null = null;

  for (const option of options) {
    let plots = targetPlots;
    let limiting: SeedKey | null = null;

    for (const s of option) {
      const have = stock[keyOf(s)] ?? 0;
      const possible = Math.floor(have / s.qty);
      if (possible < plots) {
        plots = possible;
        limiting = keyOf(s);
      }
    }

    const used: SeedStock = {};
    const leftover: SeedStock = { ...stock };
    for (const s of option) {
      const n = s.qty * plots;
      used[keyOf(s)] = n;
      leftover[keyOf(s)] = (stock[keyOf(s)] ?? 0) - n;
    }

    const result: Leftovers = {
      option,
      plots,
      missing: Math.max(0, targetPlots - plots),
      used,
      leftover,
      limiting: plots >= targetPlots ? null : limiting,
      harvestMin: plots * berry.yieldMin,
      harvestMax: plots * berry.yieldMax,
    };

    if (!best || result.plots > best.plots) best = result;
  }

  return best!;
}
