import { BERRY_BY_ID } from '@/data/berries';
import { CRAFT_BY_ID, MATERIAL_BY_ID } from '@/data/crafts';
import type { Berry, Seed } from '@/types';
import { seedOptions } from './seeds';

export interface TreeNode {
  id: string;
  name: string;
  qty: number;
  kind: 'craft' | 'berry' | 'material' | 'powder';
  children: TreeNode[];
}

export interface Needs {
  /** Polvo de Baya total. Equivale a esa misma cantidad de bayas cualesquiera. */
  powder: number;
  /** Bayas concretas que hay que cultivar. */
  berries: Map<string, number>;
  /** Materia prima que hay que conseguir o comprar. */
  materials: Map<string, number>;
  tree: TreeNode | null;
}

export const nameOf = (id: string): string =>
  CRAFT_BY_ID.get(id)?.es ?? BERRY_BY_ID.get(id)?.es ?? MATERIAL_BY_ID.get(id)?.es ?? id;

/** Minúsculas y sin acentos, para buscar. */
export const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Expande una receta hasta materia prima.
 * Baja por todo lo que se fabrica y se detiene en bayas (se cultivan) y materiales (se consiguen).
 */
export function expand(id: string, qty: number): Needs {
  const needs: Needs = { powder: 0, berries: new Map(), materials: new Map(), tree: null };
  if (qty <= 0) return needs;

  const add = (map: Map<string, number>, key: string, n: number) =>
    map.set(key, (map.get(key) ?? 0) + n);

  const walk = (itemId: string, want: number, seen: Set<string>): TreeNode => {
    const craft = CRAFT_BY_ID.get(itemId);

    if (craft && !seen.has(itemId)) {
      const batches = Math.ceil(want / craft.makes);
      const node: TreeNode = {
        id: itemId, name: craft.es, qty: want, kind: 'craft', children: [],
      };
      const next = new Set(seen).add(itemId);

      if (craft.powder > 0) {
        const powder = craft.powder * batches;
        needs.powder += powder;
        node.children.push({
          id: 'powder', name: 'Polvo de Baya', qty: powder, kind: 'powder', children: [],
        });
      }
      for (const ing of craft.ingredients) {
        node.children.push(walk(ing.id, ing.qty * batches, next));
      }
      return node;
    }

    if (BERRY_BY_ID.has(itemId)) {
      add(needs.berries, itemId, want);
      return { id: itemId, name: nameOf(itemId), qty: want, kind: 'berry', children: [] };
    }

    add(needs.materials, itemId, want);
    return { id: itemId, name: nameOf(itemId), qty: want, kind: 'material', children: [] };
  };

  needs.tree = walk(id, qty, new Set());
  return needs;
}

export type YieldMode = 'min' | 'max';

export interface PlotPlan {
  berry: Berry;
  berries: number;
  plots: number;
  seeds: Seed[];
  /** Semillas totales, ya multiplicadas por las parcelas. */
  totalSeeds: Seed[];
}

/** Convierte una cantidad de bayas en parcelas y en semillas a plantar. */
export function toPlots(berry: Berry, berries: number, mode: YieldMode = 'min'): PlotPlan {
  const perPlot = mode === 'min' ? berry.yieldMin : berry.yieldMax;
  const plots = Math.ceil(berries / perPlot);
  const seeds = seedOptions(berry.flavors)[0] ?? [];
  return {
    berry,
    berries,
    plots,
    seeds,
    totalSeeds: seeds.map((s) => ({ ...s, qty: s.qty * plots })),
  };
}

/** Separador de miles. */
export const fmt = (n: number) => n.toLocaleString('es-MX');
