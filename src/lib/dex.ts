import names from '@/data/dex/names.json';
import speciesNames from '@/data/dex/species-names.json';

/**
 * Datos de Pokédex incluidos en la app (Gen I–V), recortados de PokéAPI a lo que
 * se usa. Cada generación es un archivo aparte que solo se carga cuando hace falta,
 * así la app funciona sin internet y arranca rápido.
 */

export interface DexEntry { id: number; name: string; url: string }

interface GenFile {
  pokemon: Record<string, any>;
  species: Record<string, any>;
  chains: Record<string, any>;
}

const loaders: Record<number, () => Promise<{ default: GenFile }>> = {
  1: () => import('@/data/dex/gen1.json'),
  2: () => import('@/data/dex/gen2.json'),
  3: () => import('@/data/dex/gen3.json'),
  4: () => import('@/data/dex/gen4.json'),
  5: () => import('@/data/dex/gen5.json'),
};
const LIMITS = [151, 251, 386, 493, 649];
const cache = new Map<number, Promise<GenFile>>();

const genOf = (id: number) => LIMITS.findIndex((max) => id <= max) + 1;

function gen(id: number): Promise<GenFile> {
  const g = genOf(id);
  if (g < 1) return Promise.reject(new Error(`Pokémon ${id} fuera de Gen I–V`));
  if (!cache.has(g)) cache.set(g, loaders[g]().then((m) => m.default));
  return cache.get(g)!;
}

/** Los 649 Pokémon de PokeMMO, en orden de Pokédex nacional. */
export const dexList = (): DexEntry[] =>
  (names as string[]).map((name, i) => ({ id: i + 1, name, url: `/${i + 1}/` }));

export async function getPokemon<T = any>(id: number): Promise<T> {
  const p = (await gen(id)).pokemon[id];
  if (!p) throw new Error(`Pokémon ${id} no encontrado`);
  return p as T;
}

export async function getSpecies<T = any>(id: number): Promise<T> {
  const s = (await gen(id)).species[id];
  if (!s) throw new Error(`Especie ${id} no encontrada`);
  return s as T;
}

/** Cadena evolutiva a partir de la referencia "chain:<n>" que trae la especie. */
export async function getChain<T = any>(speciesId: number, ref: string): Promise<T> {
  const chainId = ref.replace('chain:', '');
  const chain = (await gen(speciesId)).chains[chainId];
  if (!chain) throw new Error(`Cadena ${chainId} no encontrada`);
  return chain as T;
}

/** Lista por nombre de especie (sin formas: "deoxys" en vez de "deoxys-normal"). */
export const speciesList = (): { id: number; name: string }[] =>
  (speciesNames as string[]).map((name, i) => ({ id: i + 1, name }));

/** Ids (Gen I–V) de todas las especies que comparten alguno de esos grupos huevo. */
export async function eggGroupMembers(groups: string[]): Promise<number[]> {
  const wanted = new Set(groups.filter((g) => g !== 'no-eggs'));
  if (!wanted.size) return [];
  const files = await Promise.all([1, 2, 3, 4, 5].map((g) => gen(LIMITS[g - 1])));
  const ids: number[] = [];
  for (const file of files) {
    for (const [id, s] of Object.entries(file.species)) {
      if ((s.egg_groups as { name: string }[]).some((e) => wanted.has(e.name))) ids.push(Number(id));
    }
  }
  return ids.sort((a, b) => a - b);
}

/** Sprite pequeño incluido en la app. */
export const pokemonSprite = (id: number) => `/sprites/pokemon/${id}.png`;
