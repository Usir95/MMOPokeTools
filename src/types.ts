export type Flavor = 'picante' | 'seco' | 'dulce' | 'amargo' | 'acido';

export const FLAVORS: Flavor[] = ['picante', 'seco', 'dulce', 'amargo', 'acido'];

export const FLAVOR_LABEL: Record<Flavor, string> = {
  picante: 'Picante',
  seco: 'Seco',
  dulce: 'Dulce',
  amargo: 'Amargo',
  acido: 'Ácido',
};

/** Puntos de sabor que exige una baya. Simple = 1 punto, Muy = 2 puntos, máx. 3 semillas por parcela. */
export type Flavors = Partial<Record<Flavor, number>>;

export interface Berry {
  id: string;
  es: string;
  en: string;
  flavors: Flavors;
  hours: number;
  yieldMin: number;
  yieldMax: number;
  effect: string;
  /** Tipo de planta. Sin valor = baya normal de semillas de sabor. */
  kind?: 'baya' | 'flor';
  /** Rendimiento confirmado. false = yieldMin/yieldMax no se muestran. */
  yieldKnown?: boolean;
  /** Botín extra que puede salir al cosechar. */
  bonus?: string;
  /** Cómo se siembra cuando no es con semillas de sabor. */
  sowing?: string;
  /**
   * Riego repetido (horas). Si existe, se riega a las `waterFirst` h de sembrar
   * (0 = al sembrar, sin aviso) y luego cada `waterEvery` h hasta la cosecha.
   */
  waterEvery?: number;
  waterFirst?: number;
}

/** Una semilla concreta que se planta. */
export interface Seed {
  flavor: Flavor;
  muy: boolean;
  qty: number;
}

export interface Craft {
  id: string;
  es: string;
  en: string;
  /** Polvo de Baya que consume (1 polvo = 1 baya machacada). */
  powder: number;
  /** Unidades que salen por fabricación. Casi siempre 1. */
  makes: number;
  ingredients: { id: string; qty: number }[];
  /** Dónde se fabrica. */
  npc: 'basico' | 'liga';
  effect: string;
  /** Aviso si la receta no está confirmada del todo. */
  warn?: string;
}

/** Materia prima: no se cultiva ni se fabrica, se consigue. */
export interface Material {
  id: string;
  es: string;
  en: string;
  source: string;
}

/** Una siembra registrada. Con la hora de inicio se calcula todo lo demás. */
export interface Crop {
  id: string;
  berryId: string;
  plantedAt: number;
}
