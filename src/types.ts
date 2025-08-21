export type Position = 'QB' | 'RB' | 'WR' | 'TE' | 'DST';
export type SlotType = 'QB' | 'RB' | 'WR' | 'TE' | 'DST' | 'FLEX' | 'BENCH';
export type Tab = 'DRAFT_TRACKER' | 'MOCK_OPPONENTS';
export type SubTab = 'ALL' | 'QB' | 'RB' | 'WR' | 'TE' | 'DST' | 'TARGETS' | 'ROSTER' | 'STRATEGY';

export interface Target {
  id: string;
  name: string;
  pos: Position;
  target: number;
  notes?: string;
  tier?: number;
  sleeper?: boolean;
}

export interface Won {
  id: string;
  name: string;
  pos: Position;
  price: number;
  slot: SlotType;
  originalTargetId?: string;
}

export interface Strategy {
  alloc: {
    QB: number;
    RB: number;
    WR: number;
    TE: number;
    DST: number;
  };
  priority: {
    QB: number;
    RB: number;
    WR: number;
    TE: number;
    DST: number;
  };
}

export const POSITIONS: Position[] = ['QB', 'RB', 'WR', 'TE', 'DST'];
export const MAIN_TABS: Tab[] = ['DRAFT_TRACKER', 'MOCK_OPPONENTS'];
export const SUB_TABS: SubTab[] = ['ALL', 'QB', 'RB', 'WR', 'TE', 'DST', 'TARGETS', 'ROSTER', 'STRATEGY'];

export const ROSTER_SLOTS: Record<SlotType, number> = {
  QB: 1,
  RB: 2,
  WR: 2,
  TE: 1,
  DST: 1,
  FLEX: 2,
  BENCH: 5,
};

export const DEFAULT_STRATEGY: Strategy = {
  alloc: {
    RB: 40,
    WR: 35,
    TE: 8,
    QB: 15,
    DST: 2,
  },
  priority: {
    RB: 1,
    WR: 2,
    TE: 3,
    QB: 4,
    DST: 5,
  },
};