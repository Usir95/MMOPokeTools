import { STATS, type StatId } from '@/data/breeding';
import { itemName, type TreeNode } from '@/lib/breedingTree';

/** Ícono del objeto que lleva un padre (incluido en la app, public/sprites/items). */
const POWER_SPRITE: Record<StatId, string> = {
  hp: 'power-weight', atk: 'power-bracer', def: 'power-belt',
  spa: 'power-lens', spd: 'power-band', spe: 'power-anklet',
};
export function heldSprite(held: TreeNode['held']): string | null {
  if (!held) return null;
  const name = held.type === 'piedra' ? 'everstone' : POWER_SPRITE[held.stat];
  return `/sprites/items/${name}.png`;
}

/** Para cada nodo criado, en qué paso se vuelve a usar (null = es el resultado final). */
export function usedInMap(root: TreeNode): Map<number, number | null> {
  const map = new Map<number, number | null>();
  const walk = (n: TreeNode) => {
    if (!n.parents) return;
    for (const p of n.parents) {
      if (p.parents) map.set(p.id, n.step);
      walk(p);
    }
  };
  map.set(root.id, null);
  walk(root);
  return map;
}

export interface CrossTextCtx { species: string; eggGroups: string; natureName: string }

const sexText = (n: TreeNode) => (n.sex === 'f' ? ' ♀' : n.sex === 'm' ? ' ♂' : '');

/** Cómo se nombra a un padre dentro de la frase del paso. */
function who(n: TreeNode, ctx: CrossTextCtx): string {
  if (n.owned) return `tu ${n.owned.label}${sexText(n)}`;
  if (n.parents) return `el ${ctx.species}${sexText(n)} del paso ${n.step}`;
  const ivs = n.ivs.length ? ` con 31 en ${n.ivs.map((id) => STATS.find((s) => s.id === id)!.short).join(', ')}` : '';
  if (n.anySpecies) return `un macho de su grupo comprado${ivs}`;
  const nat = n.nature && ctx.natureName ? ` ${ctx.natureName}` : '';
  return `un ${ctx.species}${sexText(n)}${nat} comprado${ivs}`;
}

/** Papel de cada padre: madre/padre si la especie tiene sexos, si no "primero"/"segundo". */
export function roleOf(n: TreeNode, index: 0 | 1): 'Madre' | 'Padre' | 'Pokémon 1' | 'Pokémon 2' {
  if (n.sex === 'f') return 'Madre';
  if (n.sex === 'm') return 'Padre';
  return index === 0 ? 'Pokémon 1' : 'Pokémon 2';
}

/** Frase corta que dice qué hacer en el paso. */
export function describeCross(c: TreeNode, ctx: CrossTextCtx): string {
  const [a, b] = c.parents!;
  let text = `Cruza ${who(a, ctx)} con ${who(b, ctx)}.`;
  const objs = ([a, b] as TreeNode[])
    .map((p, i) => {
      if (!p.held) return '';
      const role = roleOf(p, i as 0 | 1);
      const to = role === 'Madre' ? 'a la madre' : role === 'Padre' ? 'al padre' : `al ${role.toLowerCase()}`;
      return `${itemName(p.held)} ${to}`;
    })
    .filter(Boolean);
  if (objs.length) text += ` Objetos: ${objs.join(' y ')}.`;
  return text;
}
