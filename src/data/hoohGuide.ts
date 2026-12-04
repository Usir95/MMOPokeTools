/**
 * Ho-Oh en 10 turnos (revancha, combate triple, nivel 100, sin consumibles).
 * Fuente: Biel, Guide Tavern de PokeMMO, con los comentarios de Algoth (21/11/2025).
 */

export type Slot = 'izq' | 'centro' | 'der';
export type MonKey = 'chandelure' | 'rotom' | 'lunatone';

export const HOOH_TEAM: { key: MonKey; name: string; sprite: number; start: Slot }[] = [
  { key: 'chandelure', name: 'Chandelure', sprite: 609, start: 'izq' },
  { key: 'rotom', name: 'Rotom-Calor', sprite: 10008, start: 'centro' },
  { key: 'lunatone', name: 'Lunatone', sprite: 337, start: 'der' },
];

export const SLOT_LABEL: Record<Slot, string> = { izq: 'Izquierda', centro: 'Centro', der: 'Derecha' };

export interface HoohAction { mon: MonKey; action: string }
export interface HoohTurn {
  n: number;
  izq: HoohAction;
  centro: HoohAction;
  der: HoohAction;
  /** Aviso que toca en este turno. */
  warn?: string;
}

const c = (action: string): HoohAction => ({ mon: 'chandelure', action });
const r = (action: string): HoohAction => ({ mon: 'rotom', action });
const l = (action: string): HoohAction => ({ mon: 'lunatone', action });

/** Chandelure y Lunatone se van cambiando de lado; Rotom se queda en el centro. */
export const HOOH_TURNS: HoohTurn[] = [
  { n: 1, izq: c('Velo Sagrado'), centro: r('Maquinación'), der: l('Protección') },
  { n: 2, izq: c('Protección'), centro: r('Maquinación'), der: l('Espacio Raro') },
  { n: 3, izq: c('Cambiar posición'), centro: r('Eliminar bestia'), der: l('Más Psique a Rotom') },
  { n: 4, izq: l('Joya de Luz'), centro: r('Eliminar bestia'), der: c('Cambiar posición') },
  { n: 5, izq: c('Cambiar posición'), centro: r('Rayo a Ho-Oh'), der: l('Joya de Luz') },
  { n: 6, izq: l('Joya de Luz'), centro: r('Eliminar bestia'), der: c('Cambiar posición'), warn: 'Que Lunatone no reciba un crítico.' },
  { n: 7, izq: c('Cambiar posición'), centro: r('Pantalla Luz'), der: l('Espacio Raro'), warn: 'El cambio puede fallar por Caída Libre.' },
  { n: 8, izq: l('Joya de Luz'), centro: r('Maquinación'), der: c('Más Psique a Rotom'), warn: 'Ho-Oh usa Fuego Sagrado al renacer. Si Lunatone cae, reinicia.' },
  { n: 9, izq: l('Joya de Luz'), centro: r('Rayo a Ho-Oh'), der: c('Bola Sombra') },
  { n: 10, izq: l('Atacar si sigue vivo'), centro: r('Atacar si sigue vivo'), der: c('Atacar si sigue vivo') },
];

/** A quién ataca cada uno cuando dice "Eliminar bestia" o "Joya de Luz". */
export const HOOH_TARGETS: { sprite: number; name: string; by: string; move: string }[] = [
  { sprite: 244, name: 'Entei', by: 'Rotom', move: 'Poder Oculto Tierra' },
  { sprite: 243, name: 'Raikou', by: 'Rotom', move: 'Poder Oculto Tierra' },
  { sprite: 245, name: 'Suicune', by: 'Rotom', move: 'Rayo' },
  { sprite: 250, name: 'Ho-Oh', by: 'Lunatone', move: 'Joya de Luz' },
];

export const HOOH_NOTES: string[] = [
  'Lunatone necesita al menos 30 IV en PS y 29 en Defensa.',
  'Si Entei sale entre las dos primeras bestias, mejor reinicia.',
  'Purificación quita los aumentos de At. Especial: puede hacer falta un turno 11.',
  'Si las posiciones cambian, sigue al Pokémon, no la columna.',
];

export const HOOH_CREDITS = 'Fuente: Biel, Guide Tavern de PokeMMO, con comentarios de Algoth (21/11/2025). Es una secuencia histórica: no garantiza la victoria.';
