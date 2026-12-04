import { STATS, type StatId } from '@/data/breeding';
import type { TreeNode, TreeResult } from '@/lib/breedingTree';

/** Precios editables por el usuario (Pokéyen). */
export interface Prices {
  target31: number;   // Pokémon de la especie objetivo con un 31
  male31: number;     // macho de su grupo huevo con un 31
  natureBase: number; // especie objetivo con la naturaleza, sin IVs
  recio: number;
  piedra: number;
  sex11: number;      // elegir sexo, especie 1:1
  sex31: number;      // elegir sexo, especie 3:1
  sex71: number;      // elegir sexo, especie 7:1
}

/** Valores orientativos: precios del GTL vistos el 2/12/2026 y tabla de la guardería. */
export const DEFAULT_PRICES: Prices = {
  target31: 10_000,
  male31: 5_000,
  natureBase: 5_000,
  recio: 10_000,
  piedra: 4_700,
  sex11: 5_000,
  sex31: 10_000,
  sex71: 25_000,
};

export const PRICE_FIELDS: { key: keyof Prices; label: string; hint: string }[] = [
  { key: 'target31', label: 'Base de la especie', hint: '1×31 en el stat que toque' },
  { key: 'male31', label: 'Macho de su grupo', hint: '1×31, cualquier especie compatible' },
  { key: 'natureBase', label: 'Base con naturaleza', hint: 'Naturaleza correcta, sin IVs' },
  { key: 'recio', label: 'Objeto Recio', hint: 'Cualquiera de los seis' },
  { key: 'piedra', label: 'Piedraeterna', hint: 'Se gasta con el padre' },
  { key: 'sex11', label: 'Elegir sexo 1:1', hint: '50 % ♂ · 50 % ♀' },
  { key: 'sex31', label: 'Elegir sexo 3:1', hint: '75/25' },
  { key: 'sex71', label: 'Elegir sexo 7:1', hint: '87,5/12,5' },
];

/** Precio de elegir sexo según la proporción de la especie; null si no aplica. */
export function sexPrice(genderRate: number, p: Prices): number | null {
  if (genderRate <= 0 || genderRate >= 8) return null; // sin sexo, o un solo sexo
  if (genderRate === 4) return p.sex11;
  if (genderRate === 2 || genderRate === 6) return p.sex31;
  return p.sex71; // 1 o 7
}

export type LeafKind = 'target' | 'male' | 'nature';
export const leafKind = (n: TreeNode): LeafKind =>
  n.nature && !n.ivs.length ? 'nature' : n.anySpecies ? 'male' : 'target';

export interface CostLine {
  key: string;
  group: 'bases' | 'objetos' | 'guarderia';
  qty: number;
  label: string;
  detail: string;
  unit: number;
  total: number;
}

export interface CostResult {
  lines: CostLine[];
  total: number;
  byGroup: Record<CostLine['group'], number>;
  /** Coste de cada cruce: objetos de los padres + bases que entran + elegir sexo. */
  perStep: Map<number, number>;
  sexChoices: number;
}

/** Precio aproximado de una base que hay que comprar. */
export const leafUnitPrice = (n: TreeNode, prices: Prices): number => {
  const k = leafKind(n);
  return k === 'male' ? prices.male31 : k === 'nature' ? prices.natureBase : prices.target31;
};

export function computeCost(
  tree: TreeResult, prices: Prices, opts: { species: string; natureName: string; genderRate: number },
): CostResult {
  const lines: CostLine[] = [];
  const short = (id: StatId) => STATS.find((s) => s.id === id)!.short;
  const unitFor = (k: LeafKind) => (k === 'male' ? prices.male31 : k === 'nature' ? prices.natureBase : prices.target31);
  const leafPrice = (n: TreeNode) => unitFor(leafKind(n));

  // Bases agrupadas por tipo, sexo y stat.
  const groups = new Map<string, CostLine>();
  for (const leaf of tree.leaves) {
    const kind = leafKind(leaf);
    const stat = leaf.ivs[0];
    const sex = leaf.sex === 'f' ? ' ♀' : leaf.sex === 'm' && kind !== 'male' ? ' ♂' : '';
    const key = `${kind}-${leaf.sex ?? ''}-${stat ?? ''}`;
    const label = kind === 'male' ? 'Macho de su grupo' : `${opts.species}${sex}`;
    const detail = kind === 'nature' ? `${opts.natureName}, sin IVs` : `1×31 ${stat ? short(stat) : ''}`;
    const g = groups.get(key) ?? { key, group: 'bases', qty: 0, label, detail, unit: unitFor(kind), total: 0 };
    g.qty++;
    g.total = g.qty * g.unit;
    groups.set(key, g);
  }
  lines.push(...[...groups.values()].sort((a, b) => b.qty - a.qty));

  for (const s of STATS) {
    const qty = tree.recios[s.id];
    if (qty) lines.push({ key: `recio-${s.id}`, group: 'objetos', qty, label: s.item, detail: short(s.id), unit: prices.recio, total: qty * prices.recio });
  }
  if (tree.piedras) {
    lines.push({ key: 'piedra', group: 'objetos', qty: tree.piedras, label: 'Piedraeterna', detail: opts.natureName, unit: prices.piedra, total: tree.piedras * prices.piedra });
  }

  const sp = sexPrice(opts.genderRate, prices);
  const sexCrosses = sp === null ? [] : tree.crosses.filter((c) => c.sex !== null);
  if (sp !== null && sexCrosses.length) {
    lines.push({ key: 'sexo', group: 'guarderia', qty: sexCrosses.length, label: 'Elegir sexo del huevo', detail: 'en la guardería', unit: sp, total: sexCrosses.length * sp });
  }

  const perStep = new Map<number, number>();
  for (const c of tree.crosses) {
    let cost = sp !== null && c.sex !== null ? sp : 0;
    for (const p of c.parents!) {
      if (p.held?.type === 'recio') cost += prices.recio;
      if (p.held?.type === 'piedra') cost += prices.piedra;
      if (!p.parents && !p.owned) cost += leafPrice(p);
    }
    perStep.set(c.step!, cost);
  }

  const byGroup = { bases: 0, objetos: 0, guarderia: 0 };
  for (const l of lines) byGroup[l.group] += l.total;
  const total = byGroup.bases + byGroup.objetos + byGroup.guarderia;
  return { lines, total, byGroup, perStep, sexChoices: sexCrosses.length };
}

export const money = (n: number) => `$${Math.round(n).toLocaleString('es-MX')}`;
