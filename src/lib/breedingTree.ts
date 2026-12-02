import { STATS, type StatId } from '@/data/breeding';

/**
 * Árbol de crianza de PokeMMO.
 *
 * Reglas:
 *  - Los dos padres se consumen en cada cruce.
 *  - Un IV que ambos padres tienen a 31 pasa seguro.
 *  - Un objeto Recio garantiza el stat del padre que lo lleva.
 *  - La Piedraeterna pasa la naturaleza; ese padre ya no puede llevar Recio.
 *
 * Con k IVs: se cruzan dos padres de k−1 que comparten k−2; cada uno lleva
 * el Recio del stat que le falta al otro.
 * Con naturaleza: padre A = (k−1 IVs + naturaleza, Piedraeterna) y
 * padre B = (k IVs sin naturaleza, Recio del stat que le falta a A).
 */

export type Held = { type: 'recio'; stat: StatId } | { type: 'piedra' } | null;
export type Sex = 'f' | 'm' | null;

export interface TreeNode {
  id: number;
  ivs: StatId[];
  nature: boolean;
  sex: Sex;
  /** Objeto que lleva cuando hace de padre. */
  held: Held;
  parents: [TreeNode, TreeNode] | null;
  /** Número de paso en que se cría (solo nodos con padres). */
  step: number | null;
  /** Hoja macho que puede ser de otra especie del grupo huevo. */
  anySpecies: boolean;
  depth: number;
}

export interface TreeOptions {
  ivs: StatId[];
  nature: boolean;
  /** Sexo pedido para el resultado final. */
  sex: Sex;
  /** La especie tiene machos y hembras (o solo hembras): hay papeles ♀/♂. */
  gendered: boolean;
}

export interface TreeResult {
  root: TreeNode;
  crosses: TreeNode[];   // en orden de paso
  leaves: TreeNode[];
  recios: Partial<Record<StatId, number>>;
  piedras: number;
}

const ORDER = STATS.map((s) => s.id);
const sortStats = (ivs: StatId[]) => [...ivs].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

export function buildTree(opts: TreeOptions): TreeResult {
  let nextId = 1;

  const make = (ivs: StatId[], nature: boolean, sex: Sex, held: Held, depth: number): TreeNode => {
    const node: TreeNode = {
      id: nextId++, ivs: sortStats(ivs), nature, sex, held, parents: null, step: null, anySpecies: false, depth,
    };
    const k = node.ivs.length;
    const fem: Sex = opts.gendered ? 'f' : null;
    const mal: Sex = opts.gendered ? 'm' : null;

    if (nature && k > 0) {
      // A: un IV menos + naturaleza (Piedraeterna). B: todos los IVs (Recio del que le falta a A).
      const missing = node.ivs[k - 1];
      const a = make(node.ivs.slice(0, -1), true, fem, { type: 'piedra' }, depth + 1);
      const b = make(node.ivs, false, mal, { type: 'recio', stat: missing }, depth + 1);
      node.parents = [a, b];
    } else if (!nature && k >= 2) {
      // A pierde el último stat, B el penúltimo; comparten el resto.
      const x = node.ivs[k - 1];
      const y = node.ivs[k - 2];
      const a = make(node.ivs.filter((s) => s !== x), false, fem, { type: 'recio', stat: y }, depth + 1);
      const b = make(node.ivs.filter((s) => s !== y), false, mal, { type: 'recio', stat: x }, depth + 1);
      node.parents = [a, b];
    }
    // Hoja: 1×31, o naturaleza sin IVs, o nada que pedir.
    if (!node.parents && opts.gendered && sex === 'm') node.anySpecies = true;
    return node;
  };

  const root = make(opts.ivs, opts.nature, opts.sex, null, 0);

  const crosses: TreeNode[] = [];
  const leaves: TreeNode[] = [];
  const recios: Partial<Record<StatId, number>> = {};
  let piedras = 0;

  // Post-orden: los padres siempre se crían antes que el hijo.
  const walk = (n: TreeNode) => {
    if (n.parents) {
      walk(n.parents[0]);
      walk(n.parents[1]);
      crosses.push(n);
      n.step = crosses.length;
      for (const p of n.parents) {
        if (p.held?.type === 'recio') recios[p.held.stat] = (recios[p.held.stat] ?? 0) + 1;
        if (p.held?.type === 'piedra') piedras++;
      }
    } else {
      leaves.push(n);
    }
  };
  walk(root);

  return { root, crosses, leaves, recios, piedras };
}

export const statShort = (id: StatId) => STATS.find((s) => s.id === id)!.short;
export const itemName = (h: Held) =>
  !h ? '' : h.type === 'piedra' ? 'Piedraeterna' : STATS.find((s) => s.id === h.stat)!.item;
