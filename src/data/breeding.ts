/** Datos fijos del planificador de crianza. */

export type StatId = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';

export const STATS: { id: StatId; short: string; label: string; item: string }[] = [
  { id: 'hp',  short: 'PS',  label: 'PS',             item: 'Pesa Recia' },
  { id: 'atk', short: 'Ata', label: 'Ataque',         item: 'Brazal Recio' },
  { id: 'def', short: 'Def', label: 'Defensa',        item: 'Cinto Recio' },
  { id: 'spa', short: 'AtE', label: 'At. Especial',   item: 'Lente Recia' },
  { id: 'spd', short: 'DfE', label: 'Def. Especial',  item: 'Banda Recia' },
  { id: 'spe', short: 'Vel', label: 'Velocidad',      item: 'Franja Recia' },
];

export interface Nature { id: string; es: string; up: StatId | null; down: StatId | null }

/** Las 25 naturalezas. up/down null = neutra. */
export const NATURES: Nature[] = [
  { id: 'hardy',   es: 'Fuerte',   up: null,  down: null },
  { id: 'lonely',  es: 'Huraña',   up: 'atk', down: 'def' },
  { id: 'brave',   es: 'Audaz',    up: 'atk', down: 'spe' },
  { id: 'adamant', es: 'Firme',    up: 'atk', down: 'spa' },
  { id: 'naughty', es: 'Pícara',   up: 'atk', down: 'spd' },
  { id: 'bold',    es: 'Osada',    up: 'def', down: 'atk' },
  { id: 'docile',  es: 'Dócil',    up: null,  down: null },
  { id: 'relaxed', es: 'Plácida',  up: 'def', down: 'spe' },
  { id: 'impish',  es: 'Agitada',  up: 'def', down: 'spa' },
  { id: 'lax',     es: 'Floja',    up: 'def', down: 'spd' },
  { id: 'timid',   es: 'Miedosa',  up: 'spe', down: 'atk' },
  { id: 'hasty',   es: 'Activa',   up: 'spe', down: 'def' },
  { id: 'serious', es: 'Seria',    up: null,  down: null },
  { id: 'jolly',   es: 'Alegre',   up: 'spe', down: 'spa' },
  { id: 'naive',   es: 'Ingenua',  up: 'spe', down: 'spd' },
  { id: 'modest',  es: 'Modesta',  up: 'spa', down: 'atk' },
  { id: 'mild',    es: 'Afable',   up: 'spa', down: 'def' },
  { id: 'quiet',   es: 'Mansa',    up: 'spa', down: 'spe' },
  { id: 'bashful', es: 'Tímida',   up: null,  down: null },
  { id: 'rash',    es: 'Alocada',  up: 'spa', down: 'spd' },
  { id: 'calm',    es: 'Serena',   up: 'spd', down: 'atk' },
  { id: 'gentle',  es: 'Amable',   up: 'spd', down: 'def' },
  { id: 'sassy',   es: 'Grosera',  up: 'spd', down: 'spe' },
  { id: 'careful', es: 'Cauta',    up: 'spd', down: 'spa' },
  { id: 'quirky',  es: 'Rara',     up: null,  down: null },
];

export const NATURE_BY_ID = new Map(NATURES.map((n) => [n.id, n]));

/** Grupos huevo de PokéAPI en español. */
export const EGG_GROUP_ES: Record<string, string> = {
  monster: 'Monstruo', water1: 'Agua 1', water2: 'Agua 2', water3: 'Agua 3',
  bug: 'Bicho', flying: 'Volador', ground: 'Campo', fairy: 'Hada', plant: 'Planta',
  humanshape: 'Humanoide', mineral: 'Mineral', indeterminate: 'Amorfo',
  ditto: 'Ditto', dragon: 'Dragón', 'no-eggs': 'Desconocido',
};

/** Atajos de objetivo. */
export const PRESETS: { id: string; label: string; hint: string; short: string; stats: StatId[] }[] = [
  { id: 'fisico',   label: 'Físico',   hint: '5×31 sin At. Especial', short: 'sin AtE', stats: ['hp', 'atk', 'def', 'spd', 'spe'] },
  { id: 'especial', label: 'Especial', hint: '5×31 sin Ataque',       short: 'sin Ata', stats: ['hp', 'def', 'spa', 'spd', 'spe'] },
  { id: 'trick',    label: 'Lento',    hint: '5×31 sin Velocidad',    short: 'sin Vel', stats: ['hp', 'atk', 'def', 'spa', 'spd'] },
  { id: 'perfecto', label: 'Perfecto', hint: '6×31',                  short: '6×31',    stats: ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] },
];

/**
 * Tamaño del árbol sin contar tu caja: cada IV perfecto duplica las bases,
 * y la naturaleza añade un nivel más (el padre con Piedraeterna no lleva Recio).
 */
export function treeSize(ivs: number, nature: boolean) {
  const levels = Math.max(ivs - 1, 0) + (nature && ivs > 0 ? 1 : 0);
  const bases = 2 ** levels;
  return { bases, breeds: bases - 1 };
}
