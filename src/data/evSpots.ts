export type Region = 'kanto' | 'johto' | 'hoenn' | 'sinnoh' | 'unova';
export type EvStat = 'hp' | 'attack' | 'defense' | 'spAttack' | 'spDefense' | 'speed';

export interface EvSpot {
  region: Region;
  stat: EvStat;
  location: string;
  method: 'Hierba' | 'Surf' | 'Cueva';
  pokemon: { id: number; name: string }[];
  hordeSize: 5;
  evs: 10;
}

export const REGION_LABEL: Record<Region, string> = {
  kanto: 'Kanto', johto: 'Johto', hoenn: 'Hoenn', sinnoh: 'Sinnoh', unova: 'Teselia',
};

export const EV_LABEL: Record<EvStat, string> = {
  hp: 'PS', attack: 'Ataque', defense: 'Defensa', spAttack: 'At. Especial',
  spDefense: 'Def. Especial', speed: 'Velocidad',
};

export const EV_SPOTS: EvSpot[] = [
  { region:'kanto', stat:'hp', location:'Ruta 14', method:'Hierba', pokemon:[{id:30,name:'Nidorina'}], hordeSize:5, evs:10 },
  { region:'kanto', stat:'attack', location:'Ruta 15', method:'Hierba', pokemon:[{id:33,name:'Nidorino'}], hordeSize:5, evs:10 },
  { region:'kanto', stat:'defense', location:'Cabo Extremo, Isla 2', method:'Hierba', pokemon:[{id:80,name:'Slowbro'}], hordeSize:5, evs:10 },
  { region:'kanto', stat:'spAttack', location:'Cabo Extremo, Isla 2', method:'Surf', pokemon:[{id:55,name:'Golduck'}], hordeSize:5, evs:10 },
  { region:'kanto', stat:'spDefense', location:'Torre Desafío, Isla 7', method:'Surf', pokemon:[{id:73,name:'Tentacruel'}], hordeSize:5, evs:10 },
  { region:'kanto', stat:'speed', location:'Prado de Isla 5', method:'Hierba', pokemon:[{id:17,name:'Pidgeotto'}], hordeSize:5, evs:10 },

  { region:'johto', stat:'hp', location:'Ruta 44', method:'Hierba', pokemon:[{id:108,name:'Lickitung'}], hordeSize:5, evs:10 },
  { region:'johto', stat:'attack', location:'Cueva del Monte Plateado', method:'Cueva', pokemon:[{id:67,name:'Machoke'}], hordeSize:5, evs:10 },
  { region:'johto', stat:'defense', location:'Ruta 45', method:'Hierba', pokemon:[{id:207,name:'Gligar'}], hordeSize:5, evs:10 },
  { region:'johto', stat:'spAttack', location:'Ruta 43', method:'Hierba', pokemon:[{id:180,name:'Flaaffy'},{id:203,name:'Girafarig'}], hordeSize:5, evs:10 },
  { region:'johto', stat:'spDefense', location:'Ruta 41', method:'Surf', pokemon:[{id:226,name:'Mantine'}], hordeSize:5, evs:10 },
  { region:'johto', stat:'speed', location:'Ciudad Endrino', method:'Surf', pokemon:[{id:61,name:'Poliwhirl'}], hordeSize:5, evs:10 },

  { region:'hoenn', stat:'hp', location:'Calle Victoria', method:'Cueva', pokemon:[{id:297,name:'Hariyama'}], hordeSize:5, evs:10 },
  { region:'hoenn', stat:'attack', location:'Ruta 120', method:'Hierba', pokemon:[{id:262,name:'Mightyena'}], hordeSize:5, evs:10 },
  { region:'hoenn', stat:'defense', location:'Guarida Magma', method:'Cueva', pokemon:[{id:324,name:'Torkoal'}], hordeSize:5, evs:10 },
  { region:'hoenn', stat:'spAttack', location:'Ruta 119', method:'Hierba', pokemon:[{id:44,name:'Gloom'}], hordeSize:5, evs:10 },
  { region:'hoenn', stat:'spDefense', location:'Frente Batalla', method:'Surf', pokemon:[{id:73,name:'Tentacruel'}], hordeSize:5, evs:10 },
  { region:'hoenn', stat:'speed', location:'Ruta 121', method:'Hierba', pokemon:[{id:264,name:'Linoone'}], hordeSize:5, evs:10 },

  { region:'sinnoh', stat:'hp', location:'Ruta 230', method:'Surf', pokemon:[{id:364,name:'Sealeo'}], hordeSize:5, evs:10 },
  { region:'sinnoh', stat:'attack', location:'Ruta 211 Este', method:'Hierba', pokemon:[{id:67,name:'Machoke'}], hordeSize:5, evs:10 },
  { region:'sinnoh', stat:'defense', location:'Ruta 222', method:'Surf', pokemon:[{id:279,name:'Pelipper'}], hordeSize:5, evs:10 },
  { region:'sinnoh', stat:'spAttack', location:'Zona Descanso', method:'Surf', pokemon:[{id:55,name:'Golduck'}], hordeSize:5, evs:10 },
  { region:'sinnoh', stat:'spDefense', location:'Liga Pokémon', method:'Surf', pokemon:[{id:73,name:'Tentacruel'}], hordeSize:5, evs:10 },
  { region:'sinnoh', stat:'speed', location:'Ruta 225', method:'Hierba', pokemon:[{id:20,name:'Raticate'},{id:22,name:'Fearow'}], hordeSize:5, evs:10 },

  { region:'unova', stat:'hp', location:'Ruta 10', method:'Hierba', pokemon:[{id:591,name:'Amoonguss'}], hordeSize:5, evs:10 },
  { region:'unova', stat:'attack', location:'Ruta 10', method:'Hierba', pokemon:[{id:626,name:'Bouffalant'}], hordeSize:5, evs:10 },
  { region:'unova', stat:'defense', location:'Bahía Arenisca', method:'Surf', pokemon:[{id:279,name:'Pelipper'}], hordeSize:5, evs:10 },
  { region:'unova', stat:'spAttack', location:'Ruta 11', method:'Hierba', pokemon:[{id:55,name:'Golduck'}], hordeSize:5, evs:10 },
  { region:'unova', stat:'spDefense', location:'Pueblo Arenisca', method:'Surf', pokemon:[{id:226,name:'Mantine'}], hordeSize:5, evs:10 },
  { region:'unova', stat:'speed', location:'Ruta 12', method:'Hierba', pokemon:[{id:78,name:'Rapidash'}], hordeSize:5, evs:10 },
];
