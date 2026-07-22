import type { Berry } from '@/types';

/**
 * Las 64 bayas de PokeMMO.
 * `flavors` son PUNTOS de sabor, no semillas: Simple = 1 punto, Muy = 2 puntos,
 * máximo 3 semillas por parcela. De ahí se calculan las combinaciones válidas.
 * Nombres en español según la nomenclatura oficial.
 */
export const BERRIES: Berry[] = [
  { id: 'cheri',  es: 'Zreza',   en: 'Cheri',   flavors: { picante: 3 }, hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Cura la parálisis' },
  { id: 'chesto', es: 'Atania',  en: 'Chesto',  flavors: { seco: 3 },    hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Despierta al Pokémon' },
  { id: 'pecha',  es: 'Duraz',   en: 'Pecha',   flavors: { dulce: 3 },   hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Cura el envenenamiento' },
  { id: 'rawst',  es: 'Safre',   en: 'Rawst',   flavors: { amargo: 3 },  hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Cura la quemadura' },
  { id: 'aspear', es: 'Perasi',  en: 'Aspear',  flavors: { acido: 3 },   hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Cura la congelación' },

  { id: 'leppa',  es: 'Zanama',  en: 'Leppa',   flavors: { picante: 2, dulce: 1, amargo: 1 }, hours: 20, yieldMin: 5, yieldMax: 7, effect: 'Restaura 10 PP' },
  { id: 'oran',   es: 'Aranja',  en: 'Oran',    flavors: { seco: 1, amargo: 1, acido: 1 },    hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Restaura 10 PS' },
  { id: 'persim', es: 'Caquic',  en: 'Persim',  flavors: { picante: 1, seco: 1, dulce: 1 },   hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Cura la confusión' },
  { id: 'lum',    es: 'Ziuela',  en: 'Lum',     flavors: { picante: 2, seco: 2, dulce: 2 },   hours: 44, yieldMin: 7, yieldMax: 10, effect: 'Cura cualquier estado' },
  { id: 'sitrus', es: 'Citrón',  en: 'Sitrus',  flavors: { dulce: 2, amargo: 2, acido: 2 },   hours: 44, yieldMin: 7, yieldMax: 10, effect: 'Restaura ¼ de los PS' },

  { id: 'figy',   es: 'Higog',   en: 'Figy',    flavors: { picante: 4 }, hours: 20, yieldMin: 4, yieldMax: 7, effect: 'Restaura ½ PS · confunde si no le gusta lo picante' },
  { id: 'wiki',   es: 'Wiki',    en: 'Wiki',    flavors: { seco: 4 },    hours: 20, yieldMin: 4, yieldMax: 7, effect: 'Restaura ½ PS · confunde si no le gusta lo seco' },
  { id: 'mago',   es: 'Ango',    en: 'Mago',    flavors: { dulce: 4 },   hours: 20, yieldMin: 4, yieldMax: 7, effect: 'Restaura ½ PS · confunde si no le gusta lo dulce' },
  { id: 'aguav',  es: 'Guaya',   en: 'Aguav',   flavors: { amargo: 4 },  hours: 20, yieldMin: 4, yieldMax: 7, effect: 'Restaura ½ PS · confunde si no le gusta lo amargo' },
  { id: 'iapapa', es: 'Pabaya',  en: 'Iapapa',  flavors: { acido: 4 },   hours: 20, yieldMin: 4, yieldMax: 7, effect: 'Restaura ½ PS · confunde si no le gusta lo ácido' },

  { id: 'razz',   es: 'Frambu',  en: 'Razz',    flavors: { picante: 1, seco: 2 },  hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Sin efecto en combate' },
  { id: 'bluk',   es: 'Oram',    en: 'Bluk',    flavors: { seco: 1, dulce: 2 },    hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Sin efecto en combate' },
  { id: 'nanab',  es: 'Latano',  en: 'Nanab',   flavors: { dulce: 2, amargo: 1 },  hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Sin efecto en combate' },
  { id: 'wepear', es: 'Peragu',  en: 'Wepear',  flavors: { amargo: 1, acido: 2 },  hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Sin efecto en combate' },
  { id: 'pinap',  es: 'Pinia',   en: 'Pinap',   flavors: { picante: 1, acido: 2 }, hours: 16, yieldMin: 3, yieldMax: 6, effect: 'Sin efecto en combate' },

  { id: 'pomeg',  es: 'Grana',   en: 'Pomeg',   flavors: { picante: 3, amargo: 1 }, hours: 44, yieldMin: 7, yieldMax: 9, effect: 'Quita 10 EV de PS' },
  { id: 'kelpsy', es: 'Algama',  en: 'Kelpsy',  flavors: { seco: 3, acido: 1 },     hours: 44, yieldMin: 7, yieldMax: 9, effect: 'Quita 10 EV de Ataque' },
  { id: 'qualot', es: 'Ispero',  en: 'Qualot',  flavors: { picante: 1, dulce: 3 },  hours: 44, yieldMin: 7, yieldMax: 9, effect: 'Quita 10 EV de Defensa' },
  { id: 'hondew', es: 'Meluce',  en: 'Hondew',  flavors: { seco: 1, amargo: 3 },    hours: 44, yieldMin: 7, yieldMax: 9, effect: 'Quita 10 EV de At. Especial' },
  { id: 'grepa',  es: 'Uvav',    en: 'Grepa',   flavors: { dulce: 1, acido: 3 },    hours: 44, yieldMin: 7, yieldMax: 9, effect: 'Quita 10 EV de Def. Especial' },
  { id: 'tamato', es: 'Tamate',  en: 'Tamato',  flavors: { picante: 3, seco: 1 },   hours: 44, yieldMin: 7, yieldMax: 9, effect: 'Quita 10 EV de Velocidad' },

  { id: 'cornn',  es: 'Mais',    en: 'Cornn',   flavors: { seco: 3, dulce: 1 },     hours: 20, yieldMin: 4, yieldMax: 7, effect: 'Sin efecto en combate' },
  { id: 'magost', es: 'Aostan',  en: 'Magost',  flavors: { dulce: 3, amargo: 1 },   hours: 20, yieldMin: 4, yieldMax: 7, effect: 'Sin efecto en combate' },
  { id: 'rabuta', es: 'Rautan',  en: 'Rabuta',  flavors: { amargo: 3, acido: 1 },   hours: 20, yieldMin: 4, yieldMax: 7, effect: 'Sin efecto en combate' },
  { id: 'nomel',  es: 'Monli',   en: 'Nomel',   flavors: { picante: 1, acido: 3 },  hours: 20, yieldMin: 4, yieldMax: 7, effect: 'Sin efecto en combate' },

  { id: 'spelon', es: 'Wikano',  en: 'Spelon',  flavors: { picante: 4, seco: 1 },   hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Sin efecto en combate' },
  { id: 'pamtre', es: 'Plama',   en: 'Pamtre',  flavors: { seco: 4, dulce: 1 },     hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Sin efecto en combate' },
  { id: 'watmel', es: 'Sambia',  en: 'Watmel',  flavors: { dulce: 4, amargo: 1 },   hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Sin efecto en combate' },
  { id: 'durin',  es: 'Rudion',  en: 'Durin',   flavors: { amargo: 4, acido: 1 },   hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Sin efecto en combate' },
  { id: 'belue',  es: 'Andano',  en: 'Belue',   flavors: { picante: 1, acido: 4 },  hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Sin efecto en combate' },

  { id: 'occa',   es: 'Caoca',   en: 'Occa',    flavors: { picante: 3, dulce: 2 },  hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Fuego supereficaz' },
  { id: 'passho', es: 'Pasio',   en: 'Passho',  flavors: { seco: 3, amargo: 2 },    hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Agua supereficaz' },
  { id: 'wacan',  es: 'Gualot',  en: 'Wacan',   flavors: { dulce: 3, acido: 2 },    hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Eléctrico supereficaz' },
  { id: 'rindo',  es: 'Tamar',   en: 'Rindo',   flavors: { picante: 2, amargo: 3 }, hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Planta supereficaz' },
  { id: 'yache',  es: 'Rimoya',  en: 'Yache',   flavors: { seco: 2, acido: 3 },     hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Hielo supereficaz' },
  { id: 'chople', es: 'Pomaro',  en: 'Chople',  flavors: { picante: 3, amargo: 2 }, hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Lucha supereficaz' },
  { id: 'kebia',  es: 'Kebia',   en: 'Kebia',   flavors: { seco: 3, acido: 2 },     hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Veneno supereficaz' },
  { id: 'shuca',  es: 'Acardo',  en: 'Shuca',   flavors: { picante: 2, dulce: 3 },  hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Tierra supereficaz' },
  { id: 'coba',   es: 'Kouba',   en: 'Coba',    flavors: { seco: 2, amargo: 3 },    hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Volador supereficaz' },
  { id: 'payapa', es: 'Payapa',  en: 'Payapa',  flavors: { dulce: 2, acido: 3 },    hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Psíquico supereficaz' },
  { id: 'tanga',  es: 'Yecana',  en: 'Tanga',   flavors: { picante: 3, acido: 2 },  hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Bicho supereficaz' },
  { id: 'charti', es: 'Alcho',   en: 'Charti',  flavors: { picante: 2, seco: 3 },   hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Roca supereficaz' },
  { id: 'kasib',  es: 'Drasi',   en: 'Kasib',   flavors: { seco: 2, dulce: 3 },     hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Fantasma supereficaz' },
  { id: 'haban',  es: 'Anjiro',  en: 'Haban',   flavors: { dulce: 2, amargo: 3 },   hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Dragón supereficaz' },
  { id: 'colbur', es: 'Dillo',   en: 'Colbur',  flavors: { picante: 2, acido: 3 },  hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Siniestro supereficaz' },
  { id: 'babiri', es: 'Baribá',  en: 'Babiri',  flavors: { picante: 3, seco: 2 },   hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Acero supereficaz' },
  { id: 'chilan', es: 'Chilan',  en: 'Chilan',  flavors: { seco: 3, dulce: 2 },     hours: 42, yieldMin: 7, yieldMax: 9, effect: 'Reduce daño de Normal' },

  { id: 'liechi', es: 'Lichi',   en: 'Liechi',  flavors: { picante: 2, seco: 1, dulce: 2 },  hours: 67, yieldMin: 10, yieldMax: 13, effect: 'Sube Ataque con PS bajos' },
  { id: 'ganlon', es: 'Gonlan',  en: 'Ganlon',  flavors: { seco: 2, dulce: 1, amargo: 2 },   hours: 67, yieldMin: 10, yieldMax: 13, effect: 'Sube Defensa con PS bajos' },
  { id: 'salac',  es: 'Aslac',   en: 'Salac',   flavors: { dulce: 2, amargo: 1, acido: 2 },  hours: 67, yieldMin: 10, yieldMax: 13, effect: 'Sube Velocidad con PS bajos' },
  { id: 'petaya', es: 'Yapati',  en: 'Petaya',  flavors: { picante: 2, amargo: 2, acido: 1 }, hours: 67, yieldMin: 10, yieldMax: 13, effect: 'Sube At. Especial con PS bajos' },
  { id: 'apicot', es: 'Aricoc',  en: 'Apicot',  flavors: { picante: 1, seco: 2, acido: 2 },  hours: 67, yieldMin: 10, yieldMax: 13, effect: 'Sube Def. Especial con PS bajos' },
  { id: 'lansat', es: 'Lansat',  en: 'Lansat',  flavors: { picante: 2, dulce: 2, acido: 2 }, hours: 67, yieldMin: 11, yieldMax: 13, effect: 'Sube golpe crítico con PS bajos' },
  { id: 'starf',  es: 'Arabol',  en: 'Starf',   flavors: { seco: 2, dulce: 2, amargo: 2 },   hours: 67, yieldMin: 11, yieldMax: 13, effect: 'Sube mucho una característica al azar' },

  { id: 'enigma', es: 'Enigma',  en: 'Enigma',  flavors: { picante: 4, seco: 2 },   hours: 42, yieldMin: 7, yieldMax: 10, effect: 'Restaura PS al recibir un supereficaz' },
  { id: 'micle',  es: 'Lagro',   en: 'Micle',   flavors: { seco: 4, dulce: 2 },     hours: 44, yieldMin: 7, yieldMax: 10, effect: 'Sube precisión una vez con PS bajos' },
  { id: 'custap', es: 'Chiri',   en: 'Custap',  flavors: { dulce: 4, amargo: 2 },   hours: 44, yieldMin: 7, yieldMax: 10, effect: 'Ataca primero una vez con PS bajos' },
  { id: 'jaboca', es: 'Jaboca',  en: 'Jaboca',  flavors: { amargo: 4, acido: 2 },   hours: 44, yieldMin: 7, yieldMax: 10, effect: 'Devuelve daño físico' },
  { id: 'rowap',  es: 'Magua',   en: 'Rowap',   flavors: { picante: 2, acido: 4 },  hours: 44, yieldMin: 7, yieldMax: 10, effect: 'Devuelve daño especial' },
];

export const BERRY_BY_ID = new Map(BERRIES.map((b) => [b.id, b]));
