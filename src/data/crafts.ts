import type { Craft, Material } from '@/types';

/**
 * Recetas de fabricación con Polvo de Baya.
 * 1 baya machacada = 1 Polvo de Baya, sea cual sea la baya.
 */
export const CRAFTS: Craft[] = [
  // --- NPC básico: Ciudad Celeste y Ciudad Portual ---
  { id: 'berry_juice', es: 'Zumo de Baya', en: 'Berry Juice', powder: 1, makes: 1, npc: 'basico', effect: 'Restaura 20 PS', ingredients: [{ id: 'fresh_water', qty: 1 }] },
  { id: 'antidote',    es: 'Antídoto',     en: 'Antidote',    powder: 1, makes: 1, npc: 'basico', effect: 'Cura el envenenamiento', ingredients: [{ id: 'pecha', qty: 1 }] },
  { id: 'burn_heal',   es: 'Antiquemar',   en: 'Burn Heal',   powder: 1, makes: 1, npc: 'basico', effect: 'Cura la quemadura', ingredients: [{ id: 'rawst', qty: 1 }] },
  { id: 'ice_heal',    es: 'Antihielo',    en: 'Ice Heal',    powder: 1, makes: 1, npc: 'basico', effect: 'Cura la congelación', ingredients: [{ id: 'aspear', qty: 1 }] },
  { id: 'awakening',   es: 'Despertar',    en: 'Awakening',   powder: 1, makes: 1, npc: 'basico', effect: 'Despierta al Pokémon', ingredients: [{ id: 'chesto', qty: 1 }] },
  { id: 'parlyz_heal', es: 'Antiparálisis', en: 'Parlyz Heal', powder: 1, makes: 1, npc: 'basico', effect: 'Cura la parálisis', ingredients: [{ id: 'cheri', qty: 1 }] },

  { id: 'heal_powder',   es: 'Polvo Cura',    en: 'Heal Powder',   powder: 0, makes: 2, npc: 'basico', effect: 'Ingrediente de fabricación', ingredients: [{ id: 'lum', qty: 1 }] },
  { id: 'energy_powder', es: 'Polvo Energía', en: 'Energy Powder', powder: 0, makes: 4, npc: 'basico', effect: 'Ingrediente de fabricación', ingredients: [{ id: 'energy_root', qty: 1 }] },

  { id: 'full_heal', es: 'Cura Total', en: 'Full Heal', powder: 6, makes: 1, npc: 'basico', effect: 'Cura cualquier estado', ingredients: [{ id: 'heal_powder', qty: 2 }] },
  { id: 'ether',     es: 'Éter',       en: 'Ether',     powder: 3, makes: 1, npc: 'basico', effect: 'Restaura 10 PP de un movimiento', ingredients: [{ id: 'leppa', qty: 1 }] },
  { id: 'elixir',    es: 'Elixir',     en: 'Elixir',    powder: 8, makes: 1, npc: 'basico', effect: 'Restaura 10 PP de todos los movimientos', ingredients: [{ id: 'leppa', qty: 3 }] },

  { id: 'hp_up',   es: 'Más PS',     en: 'HP Up',   powder: 3, makes: 1, npc: 'basico', effect: '+10 EV de PS', ingredients: [{ id: 'health_wing', qty: 1 }] },
  { id: 'protein', es: 'Proteína',   en: 'Protein', powder: 3, makes: 1, npc: 'basico', effect: '+10 EV de Ataque', ingredients: [{ id: 'muscle_wing', qty: 1 }] },
  { id: 'iron',    es: 'Hierro',     en: 'Iron',    powder: 3, makes: 1, npc: 'basico', effect: '+10 EV de Defensa', ingredients: [{ id: 'resist_wing', qty: 1 }] },
  { id: 'calcium', es: 'Calcio',     en: 'Calcium', powder: 3, makes: 1, npc: 'basico', effect: '+10 EV de At. Especial', ingredients: [{ id: 'genius_wing', qty: 1 }] },
  { id: 'zinc',    es: 'Zinc',       en: 'Zinc',    powder: 3, makes: 1, npc: 'basico', effect: '+10 EV de Def. Especial', ingredients: [{ id: 'clever_wing', qty: 1 }] },
  { id: 'carbos',  es: 'Carburante', en: 'Carbos',  powder: 3, makes: 1, npc: 'basico', effect: '+10 EV de Velocidad', ingredients: [{ id: 'swift_wing', qty: 1 }] },

  // --- NPC de la Liga: Meseta Añil y Cd. Arrecípolis ---
  { id: 'max_potion', es: 'Máx Poción', en: 'Max Potion', powder: 8, makes: 1, npc: 'liga', effect: 'Restaura todos los PS', ingredients: [{ id: 'energy_powder', qty: 2 }] },
  {
    id: 'full_restore', es: 'Restaurar Todo', en: 'Full Restore', powder: 12, makes: 1, npc: 'liga',
    effect: 'Restaura todos los PS y cura el estado',
    ingredients: [{ id: 'heal_powder', qty: 3 }, { id: 'energy_powder', qty: 3 }],
    warn: 'El Polvo Energía figura como 2 o como 3 según la fuente. Comprueba lo que muestra el NPC.',
  },
  {
    id: 'max_revive', es: 'Máximo Revivir', en: 'Max Revive', powder: 14, makes: 1, npc: 'liga',
    effect: 'Revive con todos los PS',
    ingredients: [{ id: 'heal_powder', qty: 4 }, { id: 'revival_herb', qty: 1 }],
    warn: 'El Polvo Cura figura como 2 o como 4 según la fuente. Comprueba lo que muestra el NPC.',
  },
  { id: 'max_ether',  es: 'Éter Máximo',   en: 'Max Ether',  powder: 8,  makes: 1, npc: 'liga', effect: 'Restaura todo el PP de un movimiento', ingredients: [{ id: 'leppa', qty: 3 }] },
  { id: 'max_elixir', es: 'Elixir Máximo', en: 'Max Elixir', powder: 16, makes: 1, npc: 'liga', effect: 'Restaura todo el PP de todos los movimientos', ingredients: [{ id: 'leppa', qty: 8 }] },
  { id: 'pp_up',      es: 'PP Up',         en: 'PP Up',      powder: 9,  makes: 1, npc: 'liga', effect: 'Sube el PP máximo de un movimiento', ingredients: [{ id: 'white_herb', qty: 1 }] },
  { id: 'pp_max',     es: 'PP Máximo',     en: 'PP Max',     powder: 24, makes: 1, npc: 'liga', effect: 'Lleva el PP de un movimiento al tope', ingredients: [{ id: 'white_herb', qty: 3 }] },
  {
    id: 'rare_candy', es: 'Caramelo Raro', en: 'Rare Candy', powder: 25, makes: 1, npc: 'liga',
    effect: 'Sube 1 nivel',
    ingredients: [{ id: 'big_mushroom', qty: 3 }],
    warn: 'También admite 1 Seta Balsámica o 6 Setitas en lugar de 3 Setas Grandes.',
  },

  // Vitaminas Hyper
  { id: 'hyper_hp_up',   es: 'Hyper Más PS',     en: 'Hyper HP Up',   powder: 14, makes: 1, npc: 'liga', effect: '+50 EV de PS', ingredients: [{ id: 'health_wing', qty: 5 }] },
  { id: 'hyper_protein', es: 'Hyper Proteína',   en: 'Hyper Protein', powder: 14, makes: 1, npc: 'liga', effect: '+50 EV de Ataque', ingredients: [{ id: 'muscle_wing', qty: 5 }] },
  { id: 'hyper_iron',    es: 'Hyper Hierro',     en: 'Hyper Iron',    powder: 14, makes: 1, npc: 'liga', effect: '+50 EV de Defensa', ingredients: [{ id: 'resist_wing', qty: 5 }] },
  { id: 'hyper_calcium', es: 'Hyper Calcio',     en: 'Hyper Calcium', powder: 14, makes: 1, npc: 'liga', effect: '+50 EV de At. Especial', ingredients: [{ id: 'genius_wing', qty: 5 }] },
  { id: 'hyper_zinc',    es: 'Hyper Zinc',       en: 'Hyper Zinc',    powder: 14, makes: 1, npc: 'liga', effect: '+50 EV de Def. Especial', ingredients: [{ id: 'clever_wing', qty: 5 }] },
  { id: 'hyper_carbos',  es: 'Hyper Carburante', en: 'Hyper Carbos',  powder: 14, makes: 1, npc: 'liga', effect: '+50 EV de Velocidad', ingredients: [{ id: 'swift_wing', qty: 5 }] },
];

/** Materia prima: ni se cultiva ni se fabrica. Aquí para el árbol de la calculadora. */
export const MATERIALS: Material[] = [
  { id: 'fresh_water',  es: 'Agua Fresca',            en: 'Fresh Water',   source: 'Máquinas expendedoras y tiendas' },
  { id: 'white_herb',   es: 'Hierba Blanca',          en: 'White Herb',    source: 'Tienda de PC del Frente Batalla (Hoenn)' },
  { id: 'revival_herb', es: 'Hierba Revitalizadora',  en: 'Revival Herb',  source: 'Rutas, tiendas y Recogida' },
  { id: 'energy_root',  es: 'Raíz Energía',           en: 'Energy Root',   source: 'Rutas, tiendas y Recogida' },
  { id: 'big_mushroom', es: 'Seta Grande',            en: 'Big Mushroom',  source: 'Recogida y objetos del mapa' },
  { id: 'health_wing',  es: 'Ala Salud',              en: 'Health Wing',   source: 'Puentes de Teselia y Recogida' },
  { id: 'muscle_wing',  es: 'Ala Músculo',            en: 'Muscle Wing',   source: 'Puentes de Teselia y Recogida' },
  { id: 'resist_wing',  es: 'Ala Resist',             en: 'Resist Wing',   source: 'Puentes de Teselia y Recogida' },
  { id: 'genius_wing',  es: 'Ala Genio',              en: 'Genius Wing',   source: 'Puentes de Teselia y Recogida' },
  { id: 'clever_wing',  es: 'Ala Lista',              en: 'Clever Wing',   source: 'Puentes de Teselia y Recogida' },
  { id: 'swift_wing',   es: 'Ala Rauda',              en: 'Swift Wing',    source: 'Puentes de Teselia y Recogida' },
];

export const CRAFT_BY_ID = new Map(CRAFTS.map((c) => [c.id, c]));
export const MATERIAL_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));

export const NPC_LABEL: Record<Craft['npc'], string> = {
  basico: 'Ciudad Celeste · Ciudad Portual',
  liga: 'Meseta Añil · Cd. Arrecípolis',
};
