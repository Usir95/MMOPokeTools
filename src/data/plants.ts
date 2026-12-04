import type { Berry } from '@/types';
import { BERRIES } from './berries';

/**
 * Flores que se cultivan en las parcelas de bayas.
 * No usan semillas de sabor, así que viven fuera de BERRIES y no entran
 * en el recetario, las semillas ni las calculadoras: solo en Cultivos.
 */
export const FLOWERS: Berry[] = [
  {
    id: 'gracidea',
    es: 'Gracídea',
    en: 'Gracidea',
    kind: 'flor',
    flavors: {},
    hours: 44,
    yieldMin: 0,
    yieldMax: 0,
    yieldKnown: false,
    effect: 'Ajusta en 1 un IV de Shaymin',
    sowing: 'Se siembran 3 Gracídeas por parcela. Riégala al sembrar y luego cada 12 h hasta cosechar',
    bonus: 'Puede dar una Hierba de naturaleza aleatoria (≈5 % por parcela, dato de jugadores)',
    // Guía de Gracídea de pokemmo-resources: regar al sembrar y cada 12 h.
    waterFirst: 0,
    waterEvery: 12,
  },
];

/** Todo lo que se puede sembrar: primero las flores, luego las bayas. */
export const PLANTS: Berry[] = [...FLOWERS, ...BERRIES];

export const PLANT_BY_ID = new Map(PLANTS.map((p) => [p.id, p]));

export const isFlower = (p: Berry) => p.kind === 'flor';
