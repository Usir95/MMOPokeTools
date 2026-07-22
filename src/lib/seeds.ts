import { FLAVORS, type Berry, type Flavor, type Flavors, type Seed } from '@/types';

const seedCount = (combo: Seed[]) => combo.reduce((n, s) => n + s.qty, 0);
const muyCount = (combo: Seed[]) => combo.reduce((n, s) => n + (s.muy ? s.qty : 0), 0);

/**
 * Todas las formas válidas de plantar una baya.
 * Una semilla Simple aporta 1 punto, una Muy aporta 2, y caben 3 semillas por parcela.
 * Se ordenan poniendo primero las que gastan menos semillas Muy, que son las escasas.
 */
export function seedOptions(flavors: Flavors, maxSeeds = 3): Seed[][] {
  const entries = FLAVORS
    .filter((f) => (flavors[f] ?? 0) > 0)
    .map((f) => [f, flavors[f]!] as [Flavor, number]);

  const out: Seed[][] = [];

  const walk = (i: number, used: number, acc: Seed[]) => {
    if (i === entries.length) {
      out.push(acc);
      return;
    }
    const [flavor, points] = entries[i];
    for (let muy = Math.floor(points / 2); muy >= 0; muy--) {
      const simple = points - muy * 2;
      const n = muy + simple;
      if (used + n > maxSeeds) continue;
      const next = [...acc];
      if (muy) next.push({ flavor, muy: true, qty: muy });
      if (simple) next.push({ flavor, muy: false, qty: simple });
      walk(i + 1, used + n, next);
    }
  };

  walk(0, 0, []);
  return out.sort((a, b) => muyCount(a) - muyCount(b) || seedCount(a) - seedCount(b));
}

/**
 * Bayas de las que se cosecha una semilla concreta.
 * Al cosechar con la herramienta se consume la baya y suelta semillas de sus sabores:
 * Simples si tiene el sabor, y Muy solo si lo tiene con 2 puntos o más.
 * Primero las más rápidas, y entre esas las que más cargan ese sabor: son las que
 * devuelven más semillas útiles por cosecha.
 */
export function seedSources(seed: Seed, berries: Berry[]): Berry[] {
  const need = seed.muy ? 2 : 1;
  const points = (b: Berry) => b.flavors[seed.flavor] ?? 0;
  return berries
    .filter((b) => points(b) >= need)
    .sort((a, b) => a.hours - b.hours || points(b) - points(a) || a.es.localeCompare(b.es, 'es'));
}

/** Concuerdan con "semilla": Seca, Amarga, Ácida. */
const SEED_NAME: Record<Flavor, string> = {
  picante: 'Picante',
  seco: 'Seca',
  dulce: 'Dulce',
  amargo: 'Amarga',
  acido: 'Ácida',
};

export function seedLabel(seed: Seed): string {
  const name = SEED_NAME[seed.flavor];
  return seed.muy ? `Muy ${name}` : name;
}

export function comboLabel(combo: Seed[]): string {
  return combo.map((s) => `${s.qty} ${seedLabel(s)}`).join(' + ');
}
