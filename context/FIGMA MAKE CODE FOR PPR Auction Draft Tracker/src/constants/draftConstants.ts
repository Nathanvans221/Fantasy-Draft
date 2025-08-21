export const ROSTER_SLOTS = {
  QB: 1,
  RB: 2,
  WR: 2,
  TE: 1,
  DST: 1,
  FLEX: 2,
  BENCH: 5
};

export const DEFAULT_TARGETS = [
  { id: '1', name: 'Josh Allen', position: 'QB', targetPrice: 35, notes: 'Elite dual-threat', tier: 1 },
  { id: '2', name: 'Christian McCaffrey', position: 'RB', targetPrice: 65, notes: 'PPR monster', tier: 1 },
  { id: '3', name: 'Cooper Kupp', position: 'WR', targetPrice: 45, notes: 'Target share king', tier: 1 },
  { id: '4', name: 'Travis Kelce', position: 'TE', targetPrice: 40, notes: 'TE1 upside', tier: 1 },
  { id: '5', name: 'San Francisco', position: 'DST', targetPrice: 3, notes: 'Top defense', tier: 2 },
  { id: '6', name: 'Saquon Barkley', position: 'RB', targetPrice: 50, notes: 'Bounce back candidate', tier: 2 },
  { id: '7', name: 'Tyreek Hill', position: 'WR', targetPrice: 42, notes: 'Speed kills', tier: 1 },
  { id: '8', name: 'Derrick Henry', position: 'RB', targetPrice: 35, notes: 'Workhorse back', tier: 2, sleep: true }
];

export const DEFAULT_STRATEGY = {
  QB: { percentage: 15, priority: 4 },
  RB: { percentage: 40, priority: 1 },
  WR: { percentage: 35, priority: 2 },
  TE: { percentage: 8, priority: 3 },
  DST: { percentage: 2, priority: 5 }
};

export const POSITIONS = ['QB', 'RB', 'WR', 'TE', 'DST'] as const;
export const TABS = ['ALL', 'QB', 'RB', 'WR', 'TE', 'DST', 'TARGETS', 'ROSTER', 'STRATEGY'] as const;