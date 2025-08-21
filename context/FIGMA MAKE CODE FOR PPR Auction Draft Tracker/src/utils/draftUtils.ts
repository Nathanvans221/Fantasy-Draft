import { ROSTER_SLOTS } from '../constants/draftConstants';

export type Position = 'QB' | 'RB' | 'WR' | 'TE' | 'DST';

export interface Player {
  id: string;
  name: string;
  position: Position;
  price: number;
  slotType: 'QB' | 'RB' | 'WR' | 'TE' | 'DST' | 'FLEX' | 'BENCH';
  originalTargetId?: string;
  originalTarget?: SuggestedTarget;
}

export interface SuggestedTarget {
  id: string;
  name: string;
  position: Position;
  targetPrice: number;
  notes?: string;
  tier?: number;
  sleep?: boolean;
}

export const autoSlot = (position: Position, wonPlayers: Player[]): 'QB' | 'RB' | 'WR' | 'TE' | 'DST' | 'FLEX' | 'BENCH' => {
  const positionCounts = wonPlayers.reduce((acc, player) => {
    acc[player.slotType] = (acc[player.slotType] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Try native position first
  if ((positionCounts[position] || 0) < ROSTER_SLOTS[position]) {
    return position;
  }

  // If RB/WR/TE and native position is full, try FLEX
  if (['RB', 'WR', 'TE'].includes(position) && (positionCounts.FLEX || 0) < ROSTER_SLOTS.FLEX) {
    return 'FLEX';
  }

  // If all starting positions are full, go to bench
  if ((positionCounts.BENCH || 0) < ROSTER_SLOTS.BENCH) {
    return 'BENCH';
  }

  // If bench is also full, default to native position (over the limit)
  return position;
};

export const getTierColor = (tier?: number) => {
  if (!tier) return 'bg-gray-600';
  switch (tier) {
    case 1: return 'bg-emerald-600';
    case 2: return 'bg-blue-600';
    case 3: return 'bg-yellow-600';
    case 4: return 'bg-orange-600';
    case 5: return 'bg-red-600';
    default: return 'bg-gray-600';
  }
};

export const calculateBudgetMetrics = (wonPlayers: Player[], budget: number) => {
  const totalSpent = wonPlayers.reduce((sum, player) => sum + player.price, 0);
  const remaining = budget - totalSpent;
  const totalSlots = Object.values(ROSTER_SLOTS).reduce((sum, count) => sum + count, 0);
  const filledSlots = wonPlayers.length;
  const slotsLeft = totalSlots - filledSlots;
  const avgPerSlot = slotsLeft > 0 ? remaining / slotsLeft : 0;

  return { totalSpent, remaining, totalSlots, filledSlots, slotsLeft, avgPerSlot };
};