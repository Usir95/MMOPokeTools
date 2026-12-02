import { STATS, type StatId } from '@/data/breeding';
import type { BoxMon } from '@/lib/boxImport';
import type { NodeNeed, OwnedRef } from '@/lib/breedingTree';

export const DITTO_ID = 132;

export interface MatchContext {
  /** Especie objetivo y su familia evolutiva (cualquiera sirve de madre). */
  familyIds: number[];
  /** Especies de sus grupos huevo (sirven de padre macho). */
  groupIds: number[];
  /** Índice en NATURES de la naturaleza pedida, o null. */
  nature: number | null;
  alphaGoal: boolean;
  gendered: boolean;
  guard?: Guard;
}

/** Reglas de protección configurables (paso 5). */
export interface GuardRules {
  team: boolean;          // equipo y cajas de combate
  minPerfect: 4 | 5 | 6 | 7; // desde cuántos 31 se considera terminado (7 = nunca)
  shiny: boolean;
  alpha: boolean;         // se ignora si el objetivo es alfa
  noWaste: boolean;       // no usar Pokémon con más 31 de los que pide el hueco
  ditto: boolean;         // ignorar todos los Ditto
  level: 0 | 50 | 100;    // ignorar desde este nivel (0 = no ignorar)
}

export interface Guard {
  rules: GuardRules;
  /** Bloqueados a mano: nunca se usan. */
  locked: Set<string>;
  /** Permitidos a mano aunque una regla los proteja. */
  allowed: Set<string>;
  /** Comprometidos en un proyecto sin terminar: clave → proyecto. */
  reserved?: Map<string, string>;
}

export const DEFAULT_RULES: GuardRules = { team: true, minPerfect: 5, shiny: true, alpha: true, noWaste: true, ditto: false, level: 100 };
export const defaultGuard = (): Guard => ({ rules: { ...DEFAULT_RULES }, locked: new Set(), allowed: new Set() });

/** Por qué un Pokémon no se usa, o null si se puede usar. */
export function protectedReason(m: BoxMon, alphaGoal: boolean, guard: Guard = defaultGuard()): string | null {
  if (m.ivsHidden) return 'IVs ocultos';
  if (guard.locked.has(m.key)) return 'Bloqueado por ti';
  const project = guard.reserved?.get(m.key);
  if (project) return `Reservado: ${project}`;
  if (guard.allowed.has(m.key)) return null;
  const r = guard.rules;
  if (r.team && m.area !== 'pc') return m.where;
  if (m.perfect.length >= r.minPerfect) return `Terminado (${m.perfect.length}×31)`;
  if (r.shiny && m.shiny) return 'Shiny';
  if (r.alpha && m.alpha && !alphaGoal) return 'Alfa';
  if (r.ditto && m.speciesId === DITTO_ID) return 'Ditto';
  if (r.level && m.level >= r.level) return `Nivel ${m.level}`;
  return null;
}

/** Pokémon que conviene avisar si un plan los gasta. */
export const isValuable = (m: BoxMon) => m.perfect.length >= 4 || m.shiny || m.alpha;

const BIT = Object.fromEntries(STATS.map((s, i) => [s.id, 1 << i])) as Record<StatId, number>;
const mask = (ivs: StatId[]) => ivs.reduce((m, s) => m | BIT[s], 0);

interface Cand { mon: BoxMon; mask: number; n31: number; female: boolean; male: boolean; family: boolean; ditto: boolean }

/**
 * Prepara la búsqueda una vez por objetivo y devuelve una función que crea
 * buscadores nuevos (cada árbol probado necesita su propia lista de "usados").
 */
export function prepareMatcher(box: BoxMon[], ctx: MatchContext) {
  const family = new Set(ctx.familyIds);
  const group = new Set(ctx.groupIds);
  const pool: Cand[] = [];
  for (const mon of box) {
    if (protectedReason(mon, ctx.alphaGoal, ctx.guard)) continue;
    if (ctx.alphaGoal && !mon.alpha) continue;
    const ditto = mon.speciesId === DITTO_ID;
    const inFamily = family.has(mon.speciesId);
    if (!ditto && !inFamily && !group.has(mon.speciesId)) continue;
    pool.push({
      mon, mask: mask(mon.perfect), n31: mon.perfect.length,
      female: mon.sex === 'f', male: mon.sex === 'm', family: inFamily, ditto,
    });
  }
  // Primero los que menos IVs desperdician; a igualdad, los de menor nivel.
  pool.sort((a, b) => a.n31 - b.n31 || a.mon.level - b.mon.level);

  const fits = (c: Cand, need: NodeNeed) => {
    if ((c.mask & mask(need.ivs)) !== mask(need.ivs)) return false;
    // No desperdiciar IVs: solo se tolera un 31 de más en los huecos baratos (0–1 IVs).
    const waste = c.n31 - need.ivs.length;
    if ((ctx.guard?.rules.noWaste ?? true) && waste > (need.ivs.length <= 1 ? 1 : 0)) return false;
    if (need.nature && c.mon.nature !== ctx.nature) return false;
    if (!ctx.gendered) return c.family || c.ditto;          // sin papeles ♀/♂: su familia o Ditto
    if (need.sex === 'f') return c.family && c.female;      // la madre decide la especie del huevo
    if (need.sex === 'm') return c.male || c.ditto;          // padre: cualquier macho compatible o Ditto
    return c.family;
  };

  return {
    size: pool.length,
    create() {
      const used = new Set<string>();
      return (need: NodeNeed): OwnedRef | null => {
        for (const c of pool) {
          if (used.has(c.mon.key) || !fits(c, need)) continue;
          used.add(c.mon.key);
          const ivs = c.mon.perfect.length ? `${c.mon.perfect.length}×31` : 'sin 31';
          return { key: c.mon.key, label: c.mon.name, where: `${c.mon.where} · Nv. ${c.mon.level} · ${ivs}` };
        }
        return null;
      };
    },
  };
}
