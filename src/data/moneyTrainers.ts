import type { Region } from '@/data/evSpots';

export type MoneyBoost = 'none' | 'amulet' | 'riches';
export interface MoneyTrainer { name: string; trainerClass: string; location: string; payout: number; note?: string }

export const MONEY_BOOSTS: Record<MoneyBoost, { label: string; multiplier: number }> = {
  none: { label: 'Sin bonus', multiplier: 1 },
  amulet: { label: 'Moneda Amuleto', multiplier: 1.5 },
  riches: { label: 'Encanto Riqueza', multiplier: 1.75 },
};

export const MONEY_TRAINERS: Record<Region, MoneyTrainer[]> = {
  kanto: [
    { name: 'Jacki', trainerClass: 'Dama', location: 'Cañón Sétano · Isla 7', payout: 5040 },
    { name: 'Gillian', trainerClass: 'Dama', location: 'Cañón Sétano · Isla 7', payout: 5040 },
    { name: 'Toby', trainerClass: 'Caballero', location: 'Ruta 11', payout: 4000 },
  ],
  johto: [
    { name: 'Alfred', trainerClass: 'Caballero', location: 'Ruta 36', payout: 4000 },
    { name: 'Milton', trainerClass: 'Caballero', location: 'Faro de Olivo', payout: 4000 },
    { name: 'Arnie', trainerClass: 'Pokéfan', location: 'Ruta 39', payout: 3200 },
  ],
  hoenn: [
    { name: 'Winston', trainerClass: 'Niño Rico', location: 'Ruta 104', payout: 4800 },
    { name: 'Cindy', trainerClass: 'Dama', location: 'Ruta 104', payout: 4800 },
    { name: 'Walter', trainerClass: 'Caballero', location: 'Ruta 121', payout: 4000 },
  ],
  sinnoh: [
    { name: 'Carlos', trainerClass: 'Jugador', location: 'Ruta 214', payout: 6000, note: 'El pago individual más alto de la ruta.' },
    { name: 'Trey', trainerClass: 'Niño Rico', location: 'Ruta 222', payout: 4240 },
    { name: 'Reina', trainerClass: 'Dama', location: 'Ruta 212', payout: 4000 },
  ],
  unova: [
    { name: 'Graham', trainerClass: 'Caballero', location: 'Ruta 13', payout: 6000, note: 'Está junto a Marian; conviene hacer ambos seguidos.' },
    { name: 'Marian', trainerClass: 'Dama', location: 'Ruta 13', payout: 6000 },
    { name: 'Zachary', trainerClass: 'Niño Rico', location: 'Centro Comercial R9', payout: 4080 },
  ],
};
