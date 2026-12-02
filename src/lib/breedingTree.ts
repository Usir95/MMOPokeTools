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

/** Lo mínimo que el árbol necesita saber de un Pokémon de tu caja. */
export interface OwnedRef {
  key: string;
  label: string;
  where: string;
}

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
  /** Pokémon de tu caja que ocupa este nodo: su rama ya no hace falta. */
  owned: OwnedRef | null;
  depth: number;
}

export interface TreeOptions {
  /** IVs pedidos. El orden decide cómo se reparten en las ramas. */
  ivs: StatId[];
  nature: boolean;
  /** Sexo pedido para el resultado final. */
  sex: Sex;
  /** La especie tiene machos y hembras (o solo hembras): hay papeles ♀/♂. */
  gendered: boolean;
  /** Si ya tienes algo que sirve para este nodo, lo devuelve (y lo reserva). */
  match?: (need: NodeNeed) => OwnedRef | null;
}

/** Requisitos de un nodo, para buscarlo en tu caja. */
export interface NodeNeed {
  ivs: StatId[];
  nature: boolean;
  sex: Sex;
  /** Nodo macho: vale cualquier especie compatible del grupo huevo. */
  anySpecies: boolean;
  isRoot: boolean;
}

export interface TreeResult {
  root: TreeNode;
  crosses: TreeNode[];   // en orden de paso
  leaves: TreeNode[];    // a conseguir (sin contar los tuyos)
  owned: TreeNode[];     // ocupados por Pokémon de tu caja
  recios: Partial<Record<StatId, number>>;
  piedras: number;
}

const ORDER = STATS.map((s) => s.id);
export const sortStats = (ivs: StatId[]) => [...ivs].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

export function buildTree(opts: TreeOptions): TreeResult {
  let nextId = 1;
  const fem: Sex = opts.gendered ? 'f' : null;
  const mal: Sex = opts.gendered ? 'm' : null;

  const make = (ord: StatId[], nature: boolean, sex: Sex, held: Held, depth: number): TreeNode => {
    const node: TreeNode = {
      id: nextId++, ivs: sortStats(ord), nature, sex, held, parents: null, step: null,
      anySpecies: opts.gendered && sex === 'm', owned: null, depth,
    };

    // El resultado final no se busca en la caja: es lo que quieres criar.
    if (depth > 0 && opts.match) {
      const hit = opts.match({ ivs: node.ivs, nature, sex, anySpecies: node.anySpecies, isRoot: false });
      if (hit) {
        node.owned = hit;
        return node;
      }
    }

    const k = ord.length;
    if (nature && k > 0) {
      const missing = ord[k - 1];
      const a = make(ord.slice(0, -1), true, fem, { type: 'piedra' }, depth + 1);
      const b = make(ord, false, mal, { type: 'recio', stat: missing }, depth + 1);
      node.parents = [a, b];
    } else if (!nature && k >= 2) {
      const x = ord[k - 1];
      const y = ord[k - 2];
      const a = make(ord.filter((s) => s !== x), false, fem, { type: 'recio', stat: y }, depth + 1);
      const b = make(ord.filter((s) => s !== y), false, mal, { type: 'recio', stat: x }, depth + 1);
      node.parents = [a, b];
    }
    // Un macho intermedio sale de la especie de su madre: solo las hojas pueden ser de otra especie.
    if (node.parents) node.anySpecies = false;
    return node;
  };

  const root = make(opts.ivs, opts.nature, opts.sex, null, 0);

  const crosses: TreeNode[] = [];
  const leaves: TreeNode[] = [];
  const owned: TreeNode[] = [];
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
    } else if (n.owned) {
      owned.push(n);
    } else {
      leaves.push(n);
    }
  };
  walk(root);

  return { root, crosses, leaves, owned, recios, piedras };
}

/** Todas las formas de ordenar los IVs (máx. 6! = 720). */
export function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((p) => [x, ...p]));
}

export const statShort = (id: StatId) => STATS.find((s) => s.id === id)!.short;
export const itemName = (h: Held) =>
  !h ? '' : h.type === 'piedra' ? 'Piedraeterna' : STATS.find((s) => s.id === h.stat)!.item;
