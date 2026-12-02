export const TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
  'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel',
] as const;

export type PokemonType = typeof TYPES[number];

export const TYPE_LABEL: Record<PokemonType, string> = {
  normal: 'Normal', fire: 'Fuego', water: 'Agua', electric: 'Eléctrico', grass: 'Planta',
  ice: 'Hielo', fighting: 'Lucha', poison: 'Veneno', ground: 'Tierra', flying: 'Volador',
  psychic: 'Psíquico', bug: 'Bicho', rock: 'Roca', ghost: 'Fantasma', dragon: 'Dragón',
  dark: 'Siniestro', steel: 'Acero',
};

export const TYPE_COLOR: Record<PokemonType, string> = {
  normal: '#9299a1', fire: '#e76d52', water: '#4d91d8', electric: '#d9ad37', grass: '#48a96b',
  ice: '#67bfc1', fighting: '#bd554d', poison: '#9a60b5', ground: '#bd8b52', flying: '#768fd0',
  psychic: '#dc6897', bug: '#91a83b', rock: '#aa9258', ghost: '#62648d', dragon: '#6c63ca',
  dark: '#58576a', steel: '#718b99',
};

const strong: Record<PokemonType, PokemonType[]> = {
  normal: [], fire: ['grass', 'ice', 'bug', 'steel'], water: ['fire', 'ground', 'rock'],
  electric: ['water', 'flying'], grass: ['water', 'ground', 'rock'], ice: ['grass', 'ground', 'flying', 'dragon'],
  fighting: ['normal', 'ice', 'rock', 'dark', 'steel'], poison: ['grass'], ground: ['fire', 'electric', 'poison', 'rock', 'steel'],
  flying: ['grass', 'fighting', 'bug'], psychic: ['fighting', 'poison'], bug: ['grass', 'psychic', 'dark'],
  rock: ['fire', 'ice', 'flying', 'bug'], ghost: ['psychic', 'ghost'], dragon: ['dragon'], dark: ['psychic', 'ghost'],
  steel: ['ice', 'rock'],
};

const weak: Record<PokemonType, PokemonType[]> = {
  normal: ['rock', 'steel'], fire: ['fire', 'water', 'rock', 'dragon'], water: ['water', 'grass', 'dragon'],
  electric: ['electric', 'grass', 'dragon'], grass: ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'],
  ice: ['fire', 'water', 'ice', 'steel'], fighting: ['poison', 'flying', 'psychic', 'bug'],
  poison: ['poison', 'ground', 'rock', 'ghost'], ground: ['grass', 'bug'], flying: ['electric', 'rock', 'steel'],
  psychic: ['psychic', 'steel'], bug: ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel'],
  rock: ['fighting', 'ground', 'steel'], ghost: ['dark'], dragon: ['steel'], dark: ['fighting', 'dark'],
  steel: ['fire', 'water', 'electric', 'steel'],
};

const immune: Partial<Record<PokemonType, PokemonType[]>> = {
  normal: ['ghost'], electric: ['ground'], fighting: ['ghost'], poison: ['steel'], ground: ['flying'],
  psychic: ['dark'], ghost: ['normal'], dragon: [],
};

/** Multiplicador de un tipo atacante contra un tipo defensor (mecánicas de Gen V). */
export function effectiveness(attack: PokemonType, defense: PokemonType): number {
  if (immune[attack]?.includes(defense)) return 0;
  if (strong[attack].includes(defense)) return 2;
  if (weak[attack].includes(defense)) return 0.5;
  return 1;
}

export function defensiveMultiplier(attack: PokemonType, defenses: PokemonType[]): number {
  return defenses.reduce((value, defense) => value * effectiveness(attack, defense), 1);
}

