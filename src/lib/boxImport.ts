import { unzipSync, strFromU8 } from 'fflate';
import { STATS, NATURES, type StatId } from '@/data/breeding';

/** Un Pokémon de tu caja, ya limpio. */
export interface BoxMon {
  key: string;
  speciesId: number;
  speciesName: string;
  name: string;
  sex: 'f' | 'm' | null;
  /** IVs en el orden PS/Ata/Def/AtE/DfE/Vel. */
  ivs: number[];
  /** Stats a 31. */
  perfect: StatId[];
  /** El cliente oculta los IVs (todos a 15). */
  ivsHidden: boolean;
  /** Índice en NATURES, o null si no se pudo leer. */
  nature: number | null;
  alpha: boolean;
  shiny: boolean;
  level: number;
  held: string | null;
  /** 'pc' | 'party' | 'battle' */
  area: 'pc' | 'party' | 'battle';
  where: string;
}

export interface BoxData {
  mons: BoxMon[];
  importedAt: number;
  fileDate: number | null;
}

const MONSTERS = /(^|\/)data\/monsters\.json$/;
const ORDER = STATS.map((s) => s.id);
const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim() : '');

/** "Modesta(Modest)" → "Modesta"; "Cromolente\nTinted Lens" → "Cromolente". */
const firstName = (v: unknown) => {
  const raw = typeof v === 'string' ? v : '';
  return clean(raw.split(/\n|\(/)[0]);
};

type RawMon = Record<string, unknown> & { capture_data?: Record<string, unknown> };

function toMon(m: RawMon, area: BoxMon['area'], where: string): BoxMon | null {
  const speciesId = Number(m.species_id);
  const ivs = String(m.ivs ?? '').split('/').map(Number);
  if (!Number.isInteger(speciesId) || speciesId <= 0 || ivs.length !== 6 || ivs.some((n) => !Number.isFinite(n))) return null;
  const natId = Number(m.nature_string_id);
  const nature = natId >= 180000 && natId < 180000 + NATURES.length ? natId - 180000 : null;
  const sexRaw = Number(m.gender);
  const held = clean(m.held_item_name);
  const key = clean(m.object_id) || [speciesId, m.ot, m.ivs, m.capture_data?.date_caught].join('|');
  return {
    key,
    speciesId,
    speciesName: clean(m.species_name) || `#${speciesId}`,
    name: clean(m.name) || clean(m.species_name) || `#${speciesId}`,
    sex: sexRaw === 0 ? 'm' : sexRaw === 1 ? 'f' : null,
    ivs,
    perfect: ORDER.filter((_, i) => ivs[i] === 31),
    ivsHidden: ivs.every((n) => n === 15),
    nature,
    alpha: m.alpha === true,
    shiny: m.shiny === true || m.secret_shiny === true,
    level: Number(m.level) || 1,
    held: held && held !== '-' ? firstName(held) : null,
    area,
    where,
  };
}

/** Lee el JSON de la exportación. pc y accountPC vienen repetidos: se quedan una vez. */
export function parseMonsters(text: string): BoxMon[] {
  const data = JSON.parse(text) as Record<string, unknown>;
  if (!data || typeof data !== 'object' || (!Array.isArray(data.pc) && !Array.isArray(data.party))) {
    throw new Error('No parece una exportación de PokeMMO: falta la lista de Pokémon.');
  }
  const out = new Map<string, BoxMon>();
  const add = (list: unknown, area: BoxMon['area'], where: string) => {
    if (!Array.isArray(list)) return;
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const mon = toMon(raw as RawMon, area, where);
      if (mon && !out.has(mon.key)) out.set(mon.key, mon);
    }
  };
  add(data.party, 'party', 'Equipo');
  if (data.battleBox && typeof data.battleBox === 'object') {
    for (const [name, list] of Object.entries(data.battleBox as Record<string, unknown>)) add(list, 'battle', clean(name) || 'Caja de combate');
  }
  add(data.pc, 'pc', 'PC');
  add(data.accountPC, 'pc', 'PC');
  return [...out.values()];
}

/** Acepta dump.zip o monsters.json. */
export async function readExport(file: File): Promise<BoxData> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  let text: string;
  if (isZip) {
    const files = unzipSync(bytes, { filter: (f) => MONSTERS.test(f.name) });
    const name = Object.keys(files)[0];
    if (!name) throw new Error('El zip no trae data/monsters.json. Exporta marcando «Pokémon Poseído».');
    text = strFromU8(files[name]);
  } else {
    text = new TextDecoder().decode(bytes);
  }
  const mons = parseMonsters(text);
  if (!mons.length) throw new Error('La exportación no tiene Pokémon legibles.');
  return { mons, importedAt: Date.now(), fileDate: file.lastModified || null };
}
