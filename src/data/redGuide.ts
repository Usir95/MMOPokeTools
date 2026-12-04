/**
 * Estrategia para vencer todas las variantes de Red.
 * Guía original de ABQNI (PokeMMO) / z彼其娘之 (BiliBili), mejoras de ZzPSYCHOzZ,
 * traducción al español de PAXPO. Actualizada el 16/05/2026.
 */
import type { StatId } from '@/data/breeding';

export interface RedMember {
  id: number;
  name: string;
  item: string;
  ability: string;
  nature: string;
  /** id de NATURES, para mandarlo a Crianza. */
  natureId: string;
  /** PS/Ata/Def/AtE/DfE/Vel; null = da igual. */
  ivs: (number | null)[];
  evs: (number | null)[];
  moves: string[];
  /** Aclaración sobre los IVs, si la guía no los detalla. */
  ivNote?: string;
  /** Para crearlo en Crianza sin consultar PokéAPI. */
  eggGroups: string[];
  genderRate: number;
}

export const RED_TEAM: RedMember[] = [
  {
    id: 242, name: 'Blissey', item: 'Casco Dentado', ability: 'Cura Natural', nature: 'Serena', natureId: 'calm',
    ivs: [31, null, 31, null, 31, null], evs: [238, null, 20, null, 252, null],
    moves: ['Teletransporte', 'Intercambio', 'Amortiguador', 'Treparrocas'], eggGroups: ['fairy'], genderRate: 8,
  },
  {
    id: 430, name: 'Honchkrow', item: 'Gafas de Sol', ability: 'Autoestima', nature: 'Firme', natureId: 'adamant',
    ivs: [null, 31, null, null, null, 31], evs: [null, 252, null, null, 252, 6],
    moves: ['Golpe Bajo', 'Protección', 'Fuerza Bruta', 'Vuelo'], eggGroups: ['flying'], genderRate: 4,
  },
  {
    id: 472, name: 'Gliscor', item: 'Gema Voladora', ability: 'Antídoto', nature: 'Firme', natureId: 'adamant',
    ivs: [31, 31, 31, null, 31, 31], evs: [6, 252, null, null, null, 252],
    moves: ['Acróbata', 'Terremoto', 'Pulimento', 'Danza Espada'], eggGroups: ['bug'], genderRate: 4,
  },
  {
    id: 131, name: 'Lapras', item: 'Dados Trucados', ability: 'Absorbe Agua', nature: 'Firme', natureId: 'adamant',
    ivs: [null, 31, null, null, null, 31], evs: [6, 252, null, null, null, 252],
    moves: ['Carámbano', 'Terremoto', 'Sustituto', 'Danza Dragón'], eggGroups: ['monster', 'water1'], genderRate: 4,
  },
  {
    id: 55, name: 'Golduck', item: 'Banda Focus', ability: 'Humedad', nature: 'Modesta', natureId: 'modest',
    ivs: [31, null, 31, 31, null, 31], evs: [null, null, 54, 204, null, 252],
    moves: ['Hidrobomba', 'Doble Filo', 'Otra Vez', 'Bostezo'], eggGroups: ['water1', 'ground'], genderRate: 4,
  },
  {
    id: 286, name: 'Breloom', item: 'Cinturón Negro', ability: 'Experto', nature: 'Firme', natureId: 'adamant',
    ivs: [31, 31, 31, null, 31, 31], evs: [6, 252, null, null, null, 252],
    moves: ['Ultrapuño', 'Demolición', 'Tumba Rocas', 'Danza Espada'], eggGroups: ['fairy', 'plant'], genderRate: 4,
    ivNote: 'La guía pide 5×31; se asume sin AtE por ser Firme.',
  },
];

export const RED_TIPS = [
  'Empieza siempre con Blissey.',
  'Si Red abre con Pikachu, usa Intercambio y luego Teletransporte: el Pokémon que entre te dice la generación.',
];

/** Nombres para los sprites de PokéAPI. */
export const MON: Record<number, string> = {
  3: 'Venusaur', 6: 'Charizard', 9: 'Blastoise', 25: 'Pikachu', 143: 'Snorlax', 196: 'Espeon',
  154: 'Meganium', 157: 'Typhlosion', 160: 'Feraligatr', 248: 'Tyranitar', 472: 'Gliscor',
  254: 'Sceptile', 257: 'Blaziken', 260: 'Swampert', 373: 'Salamence', 376: 'Metagross',
  389: 'Torterra', 392: 'Infernape', 395: 'Empoleon', 398: 'Staraptor', 445: 'Garchomp',
  497: 'Serperior', 500: 'Emboar', 503: 'Samurott', 530: 'Excadrill', 635: 'Hydreigon',
};

export interface RedLead {
  /** Pokémon con los que puede abrir Red en este caso. */
  mons: number[];
  steps: string[];
}

export interface RedTarget { id: number; action?: string }
export interface RedSection { title: string; targets: RedTarget[] }

export interface RedGen {
  gen: number;
  leads: RedLead[];
  sections: RedSection[];
}

const SIGUE_EMBOAR = 'Sigue la solución de Emboar.';

export const RED_GENS: RedGen[] = [
  {
    gen: 1,
    leads: [
      { mons: [3, 6, 9, 196], steps: ['Teletransporte a Honchkrow → Golpe Bajo.'] },
      { mons: [25], steps: ['Intercambio.', 'Teletransporte a Honchkrow → Golpe Bajo.'] },
      { mons: [143], steps: ['Teletransporte a Breloom → Demolición.', 'Cambia a Honchkrow → Golpe Bajo.'] },
    ],
    sections: [
      { title: 'Su 2º Pokémon', targets: [{ id: 3, action: 'Golpe Bajo ×2' }, { id: 6, action: 'Protección + Golpe Bajo' }, { id: 9, action: 'Golpe Bajo ×2' }] },
      { title: 'Los que quedan', targets: [{ id: 3, action: 'Golpe Bajo' }, { id: 9, action: 'Golpe Bajo ×2' }, { id: 25, action: 'Golpe Bajo' }, { id: 143, action: 'Fuerza Bruta' }] },
    ],
  },
  {
    gen: 2,
    leads: [
      { mons: [472], steps: ['Cambia directo a Golduck → Otra Vez.', 'Saca a Gliscor → Danza Espada ×2 + Pulimento.'] },
    ],
    sections: [
      { title: 'Ataca con Acróbata', targets: [{ id: 472 }, { id: 160 }, { id: 154 }] },
      { title: 'Ataca con Terremoto', targets: [{ id: 25 }, { id: 157 }, { id: 248 }] },
    ],
  },
  {
    gen: 3,
    leads: [
      { mons: [260], steps: ['Cambia directo a Golduck → Otra Vez.', 'Saca a Gliscor → Danza Espada + Pulimento.'] },
    ],
    sections: [
      { title: 'Ataca con Acróbata', targets: [{ id: 260 }, { id: 257 }, { id: 254 }, { id: 373 }] },
      { title: 'Ataca con Terremoto', targets: [{ id: 25 }, { id: 376 }] },
    ],
  },
  {
    gen: 4,
    leads: [
      {
        mons: [398],
        steps: [
          'Cambia directo a Blissey → Staraptor hace OHKO y se debilita.',
          'Si entra Lapras, sacrifica a Gliscor, saca a Breloom y luego a Blissey.',
          'Saca a Lapras → Danza Dragón ×2 + Sustituto.',
        ],
      },
    ],
    sections: [
      { title: 'Ataca con Carámbano', targets: [{ id: 25 }, { id: 392 }, { id: 389 }, { id: 445 }] },
      { title: 'Ataca con Terremoto', targets: [{ id: 395 }] },
    ],
  },
  {
    gen: 5,
    leads: [
      { mons: [530], steps: ['Sacrifica a Honchkrow.', 'Breloom → Ultrapuño.', SIGUE_EMBOAR] },
      { mons: [25], steps: ['Intercambio.', 'Teletransporte a Honchkrow → Golpe Bajo.', SIGUE_EMBOAR] },
      { mons: [635, 503, 497], steps: ['Teletransporte.', SIGUE_EMBOAR] },
      {
        mons: [500],
        steps: [
          'Sacrifica a Lapras (omite este paso si entró Golduck).',
          'Saca a Golduck → Bostezo + Doble Filo.',
          'Breloom → Danza Espada + Ultrapuño.',
        ],
      },
    ],
    sections: [
      { title: 'Ataca con Ultrapuño', targets: [{ id: 25 }, { id: 635 }, { id: 497, action: 'Ultrapuño ×2' }, { id: 530 }] },
      { title: 'Ataca con Demolición', targets: [{ id: 503 }] },
    ],
  },
];

export const EMBOAR_ID = 500;
export const SIGUE_EMBOAR_TEXT = SIGUE_EMBOAR;

/** Todas las aperturas posibles, sin repetir (Pikachu sale en Gen 1 y Gen 5). */
export const RED_OPENERS: { id: number; gens: number[] }[] = (() => {
  const map = new Map<number, number[]>();
  for (const g of RED_GENS) for (const l of g.leads) for (const id of l.mons) map.set(id, [...(map.get(id) ?? []), g.gen]);
  return [...map.entries()].map(([id, gens]) => ({ id, gens }));
})();

export const RED_CREDITS = 'Guía de ABQNI (PokeMMO) y z彼其娘之 (BiliBili), con mejoras de ZzPSYCHOzZ. Traducción al español de PAXPO. Actualizada el 16/05/2026.';

export const STAT_ORDER: StatId[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
