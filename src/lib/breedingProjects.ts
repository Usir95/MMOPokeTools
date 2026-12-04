import type { StatId } from '@/data/breeding';
import type { TreeNode } from '@/lib/breedingTree';
import { notifyBadges } from '@/lib/badges';

/** Un plan guardado. El árbol es una copia: no cambia aunque cambien tu caja o los precios. */
export interface Project {
  id: string;
  name: string;
  createdAt: number;
  finishedAt: number | null;
  speciesId: number | null;
  speciesName: string;
  natureName: string;
  eggGroups: string;
  ivs: StatId[];
  total: number;
  root: TreeNode;
  /** Pasos marcados como hechos. */
  done: number[];
  /** Objetivo tal como estaba al guardar, para volver a cargarlo. */
  goal: unknown;
  /** Fecha de importación de la caja con la que se armó (o se revisó) el plan. */
  boxAt?: number;
}

const KEY = 'pokeapp.breeding.projects';

export function loadProjects(): Project[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((p): p is Project =>
      !!p && typeof p === 'object' && typeof (p as Project).id === 'string'
      && typeof (p as Project).root === 'object' && Array.isArray((p as Project).done));
  } catch {
    return [];
  }
}

export function saveProjects(list: Project[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    notifyBadges();
    return true;
  } catch {
    return false;
  }
}

/** Cruces en orden de paso (los números ya vienen guardados en el árbol). */
export function projectCrosses(root: TreeNode): TreeNode[] {
  const out: TreeNode[] = [];
  const walk = (n: TreeNode) => {
    if (!n.parents) return;
    walk(n.parents[0]);
    walk(n.parents[1]);
    out.push(n);
  };
  walk(root);
  return out;
}

/** Pokémon de tu caja que usa el proyecto. */
export function projectOwned(root: TreeNode): TreeNode[] {
  const out: TreeNode[] = [];
  const walk = (n: TreeNode) => {
    if (n.owned) out.push(n);
    n.parents?.forEach(walk);
  };
  walk(root);
  return out;
}

/**
 * Reservas: Pokémon de tu caja comprometidos en proyectos sin terminar
 * y cuyo cruce aún no se ha hecho. Clave → nombre del proyecto.
 */
export function reservations(list: Project[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const p of list) {
    if (p.finishedAt) continue;
    const done = new Set(p.done);
    const walk = (n: TreeNode) => {
      if (!n.parents) return;
      for (const parent of n.parents) {
        if (parent.owned && !done.has(n.step!)) map.set(parent.owned.key, p.name);
        walk(parent);
      }
    };
    walk(p.root);
  }
  return map;
}

/** Pasos que faltan (cruces sin marcar). */
export function pendingCrosses(p: Project): TreeNode[] {
  const done = new Set(p.done);
  return projectCrosses(p.root).filter((c) => !done.has(c.step!));
}

/** Copia profunda segura del árbol para guardarlo. */
export const snapshot = (root: TreeNode): TreeNode => JSON.parse(JSON.stringify(root)) as TreeNode;
