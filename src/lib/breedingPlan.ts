import { buildTree, permutations, sortStats, type TreeOptions, type TreeResult } from '@/lib/breedingTree';
import { computeCost, type CostResult, type Prices } from '@/lib/breedingCost';
import type { prepareMatcher } from '@/lib/boxMatch';

export interface PlanResult {
  tree: TreeResult;
  cost: CostResult;
  /** Plan sin usar tu caja, para comparar. */
  baseline: CostResult;
  baselineTree: TreeResult;
  /** Repartos de stats probados. */
  tried: number;
}

/**
 * Elige el reparto de stats entre ramas que más aprovecha tu caja.
 * Sin caja, el reparto por defecto (orden PS → Vel).
 */
export function bestPlan(
  opts: Omit<TreeOptions, 'match'>,
  prices: Prices,
  costCtx: { species: string; natureName: string; genderRate: number },
  matcher: ReturnType<typeof prepareMatcher> | null,
): PlanResult {
  const baseOpts = { ...opts, ivs: sortStats(opts.ivs) };
  const baselineTree = buildTree(baseOpts);
  const baseline = computeCost(baselineTree, prices, costCtx);
  if (!matcher || !matcher.size) {
    return { tree: baselineTree, cost: baseline, baseline, baselineTree, tried: 1 };
  }

  let best: { tree: TreeResult; cost: CostResult } | null = null;
  const orders = permutations(baseOpts.ivs);
  for (const ivs of orders) {
    const tree = buildTree({ ...baseOpts, ivs, match: matcher.create() });
    const cost = computeCost(tree, prices, costCtx);
    if (!best
      || cost.total < best.cost.total
      || (cost.total === best.cost.total && tree.owned.length < best.tree.owned.length)) {
      best = { tree, cost };
    }
  }
  return { ...best!, baseline, baselineTree, tried: orders.length };
}
