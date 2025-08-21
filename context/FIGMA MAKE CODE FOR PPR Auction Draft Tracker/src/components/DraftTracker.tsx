import { useState, useEffect, useMemo } from 'react';
import { ROSTER_SLOTS, DEFAULT_TARGETS, DEFAULT_STRATEGY, POSITIONS, TABS } from '../constants/draftConstants';
import { autoSlot, getTierColor, calculateBudgetMetrics, type Player, type SuggestedTarget, type Position } from '../utils/draftUtils';

type Tab = typeof TABS[number];
type StrategyAllocation = { percentage: number; priority: number };

export default function DraftTracker() {
  // State declarations
  const [budget, setBudget] = useState(200);
  const [wonPlayers, setWonPlayers] = useState<Player[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [notes, setNotes] = useState('');
  const [suggestedTargets, setSuggestedTargets] = useState<SuggestedTarget[]>(DEFAULT_TARGETS);
  const [strategy, setStrategy] = useState<Record<Position, StrategyAllocation>>(DEFAULT_STRATEGY);
  const [quickAddName, setQuickAddName] = useState('');
  const [quickAddPosition, setQuickAddPosition] = useState<Position>('RB');
  const [quickAddPrice, setQuickAddPrice] = useState('');
  const [quickAddCollapsed, setQuickAddCollapsed] = useState(true);
  const [filterTier, setFilterTier] = useState<number | null>(null);
  const [filterSleeper, setFilterSleeper] = useState<boolean | null>(null);
  const [addTargetName, setAddTargetName] = useState('');
  const [addTargetPosition, setAddTargetPosition] = useState<Position>('RB');
  const [addTargetPrice, setAddTargetPrice] = useState('');
  const [addTargetNotes, setAddTargetNotes] = useState('');
  const [addTargetTier, setAddTargetTier] = useState<number | ''>('');
  const [addTargetSleep, setAddTargetSleep] = useState(false);
  const [csvImportStatus, setCsvImportStatus] = useState<string>('');
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [modalPlayer, setModalPlayer] = useState<{ name: string; position: Position; targetPrice: number; targetId?: string; originalTarget?: SuggestedTarget } | null>(null);
  const [modalPrice, setModalPrice] = useState('');

  // localStorage effects
  useEffect(() => {
    const keys = ['budget', 'wonPlayers', 'activeTab', 'notes', 'suggestedTargets', 'strategy', 'quickAddCollapsed', 'filterTier', 'filterSleeper'];
    keys.forEach(key => {
      const saved = localStorage.getItem(`draft_${key}`);
      if (saved) {
        switch (key) {
          case 'budget': setBudget(parseInt(saved)); break;
          case 'wonPlayers': setWonPlayers(JSON.parse(saved)); break;
          case 'activeTab': setActiveTab(saved as Tab); break;
          case 'notes': setNotes(saved); break;
          case 'suggestedTargets': setSuggestedTargets(JSON.parse(saved)); break;
          case 'strategy': setStrategy(JSON.parse(saved)); break;
          case 'quickAddCollapsed': setQuickAddCollapsed(JSON.parse(saved)); break;
          case 'filterTier': setFilterTier(JSON.parse(saved)); break;
          case 'filterSleeper': setFilterSleeper(JSON.parse(saved)); break;
        }
      }
    });
  }, []);

  useEffect(() => localStorage.setItem('draft_budget', budget.toString()), [budget]);
  useEffect(() => localStorage.setItem('draft_wonPlayers', JSON.stringify(wonPlayers)), [wonPlayers]);
  useEffect(() => localStorage.setItem('draft_activeTab', activeTab), [activeTab]);
  useEffect(() => localStorage.setItem('draft_notes', notes), [notes]);
  useEffect(() => localStorage.setItem('draft_suggestedTargets', JSON.stringify(suggestedTargets)), [suggestedTargets]);
  useEffect(() => localStorage.setItem('draft_strategy', JSON.stringify(strategy)), [strategy]);
  useEffect(() => localStorage.setItem('draft_quickAddCollapsed', JSON.stringify(quickAddCollapsed)), [quickAddCollapsed]);
  useEffect(() => localStorage.setItem('draft_filterTier', JSON.stringify(filterTier)), [filterTier]);
  useEffect(() => localStorage.setItem('draft_filterSleeper', JSON.stringify(filterSleeper)), [filterSleeper]);

  // Player management functions
  const addPlayer = (name: string, position: Position, price: number, targetId?: string, originalTarget?: SuggestedTarget) => {
    const newPlayer: Player = {
      id: Date.now().toString(),
      name,
      position,
      price,
      slotType: autoSlot(position, wonPlayers),
      originalTargetId: targetId,
      originalTarget: originalTarget
    };
    setWonPlayers(prev => [...prev, newPlayer]);
    if (targetId) setSuggestedTargets(prev => prev.filter(t => t.id !== targetId));
  };

  const removePlayer = (playerId: string) => {
    const playerToRemove = wonPlayers.find(p => p.id === playerId);
    if (playerToRemove) {
      setWonPlayers(prev => prev.filter(p => p.id !== playerId));
      if (playerToRemove.originalTargetId && playerToRemove.originalTarget) {
        setSuggestedTargets(prev => [...prev, playerToRemove.originalTarget!]);
      }
    }
  };

  const addTarget = () => {
    if (addTargetName && addTargetPrice) {
      const newTarget: SuggestedTarget = {
        id: Date.now().toString(),
        name: addTargetName,
        position: addTargetPosition,
        targetPrice: parseInt(addTargetPrice),
        notes: addTargetNotes || undefined,
        tier: addTargetTier ? Number(addTargetTier) : undefined,
        sleep: addTargetSleep || undefined
      };
      setSuggestedTargets(prev => [...prev, newTarget]);
      setAddTargetName(''); setAddTargetPrice(''); setAddTargetNotes(''); setAddTargetTier(''); setAddTargetSleep(false);
    }
  };

  // CSV Import handler
  const handleCsvImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const csv = e.target?.result as string;
      const lines = csv.split('\n').filter(line => line.trim());
      
      if (lines.length === 0) {
        setCsvImportStatus('Empty file');
        return;
      }

      const startIndex = lines[0].toLowerCase().includes('name') || 
                         lines[0].toLowerCase().includes('position') || 
                         lines[0].toLowerCase().includes('price') ? 1 : 0;

      let importedCount = 0;
      const newTargets: SuggestedTarget[] = [];

      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const columns = line.split(',').map(col => col.trim().replace(/"/g, ''));
        
        if (columns.length >= 3) {
          const [name, position, priceStr, notes, tierStr, sleepStr] = columns;
          const targetPrice = parseInt(priceStr);
          const tier = tierStr && !isNaN(parseInt(tierStr)) ? parseInt(tierStr) : undefined;
          
          // Fixed sleep parsing logic to handle both TRUE and FALSE values
          let sleep: boolean | undefined = undefined;
          if (sleepStr) {
            const sleepLower = sleepStr.toLowerCase().trim();
            if (['true', '1', 'yes', 'y'].includes(sleepLower)) {
              sleep = true;
            } else if (['false', '0', 'no', 'n'].includes(sleepLower)) {
              sleep = false;
            }
            // If it doesn't match either true or false patterns, leave as undefined
          }
          
          if (name && position && !isNaN(targetPrice) && 
              ['QB', 'RB', 'WR', 'TE', 'DST'].includes(position.toUpperCase())) {
            newTargets.push({
              id: `csv-${Date.now()}-${i}`,
              name: name,
              position: position.toUpperCase() as Position,
              targetPrice: targetPrice,
              notes: notes || undefined,
              tier: tier,
              sleep: sleep === true ? true : undefined // Only set sleep if explicitly true
            });
            importedCount++;
          }
        }
      }

      if (newTargets.length > 0) {
        setSuggestedTargets(prev => [...prev, ...newTargets]);
        setCsvImportStatus(`Imported ${importedCount} targets successfully`);
      } else {
        setCsvImportStatus('No valid targets found in file');
      }

      event.target.value = '';
    };

    reader.readAsText(file);
  };

  useEffect(() => {
    if (csvImportStatus) {
      const timer = setTimeout(() => setCsvImportStatus(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [csvImportStatus]);

  // Modal and form handlers
  const openPriceModal = (name: string, position: Position, targetPrice: number, targetId?: string) => {
    const originalTarget = targetId ? suggestedTargets.find(t => t.id === targetId) : undefined;
    setModalPlayer({ name, position, targetPrice, targetId, originalTarget });
    setModalPrice(targetPrice.toString());
    setShowPriceModal(true);
  };

  const confirmAddPlayer = () => {
    if (modalPlayer && modalPrice) {
      addPlayer(modalPlayer.name, modalPlayer.position, parseInt(modalPrice), modalPlayer.targetId, modalPlayer.originalTarget);
      setShowPriceModal(false); setModalPlayer(null); setModalPrice('');
    }
  };

  const cancelModal = () => {
    setShowPriceModal(false); setModalPlayer(null); setModalPrice('');
  };

  const handleQuickAdd = () => {
    if (quickAddName && quickAddPrice) {
      openPriceModal(quickAddName, quickAddPosition, parseInt(quickAddPrice));
      setQuickAddName(''); setQuickAddPrice('');
    }
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all data?')) {
      setBudget(200); setWonPlayers([]); setActiveTab('ALL'); setSearchTerm(''); setNotes('');
      setQuickAddName(''); setQuickAddPrice(''); setSuggestedTargets(DEFAULT_TARGETS); setStrategy(DEFAULT_STRATEGY);
      setAddTargetName(''); setAddTargetPrice(''); setAddTargetNotes(''); setAddTargetTier(''); setAddTargetSleep(false);
      setCsvImportStatus(''); setQuickAddCollapsed(true); setFilterTier(null); setFilterSleeper(null);
    }
  };

  // Calculations
  const { totalSpent, remaining, totalSlots, filledSlots, slotsLeft, avgPerSlot } = calculateBudgetMetrics(wonPlayers, budget);

  const strategyCalculations = useMemo(() => {
    const actualSpending = POSITIONS.reduce((acc, pos) => {
      acc[pos] = wonPlayers.filter(p => p.position === pos).reduce((sum, p) => sum + p.price, 0);
      return acc;
    }, {} as Record<Position, number>);

    const targetSpending = POSITIONS.reduce((acc, pos) => {
      acc[pos] = Math.round((strategy[pos].percentage / 100) * budget);
      return acc;
    }, {} as Record<Position, number>);

    const variance = POSITIONS.reduce((acc, pos) => {
      acc[pos] = actualSpending[pos] - targetSpending[pos];
      return acc;
    }, {} as Record<Position, number>);

    const totalOverspent = POSITIONS.reduce((sum, pos) => variance[pos] > 0 ? sum + variance[pos] : sum, 0);
    const underspentPositions = POSITIONS.filter(pos => variance[pos] <= 0);
    const prioritySortedUnderspent = underspentPositions.sort((a, b) => strategy[a].priority - strategy[b].priority);
    
    const adjustedBudgets = { ...targetSpending };
    
    if (totalOverspent > 0 && prioritySortedUnderspent.length > 0) {
      let remainingOverspent = totalOverspent;
      
      prioritySortedUnderspent.forEach((pos, index) => {
        if (remainingOverspent > 0) {
          const isLastPosition = index === prioritySortedUnderspent.length - 1;
          const reduction = isLastPosition ? remainingOverspent : Math.round(remainingOverspent / (prioritySortedUnderspent.length - index));
          adjustedBudgets[pos] = Math.max(0, targetSpending[pos] - reduction);
          remainingOverspent -= (targetSpending[pos] - adjustedBudgets[pos]);
        }
      });
    }

    return { actualSpending, targetSpending, variance, adjustedBudgets, totalOverspent };
  }, [wonPlayers, strategy, budget]);

  const rosterBySlot = useMemo(() => {
    const organized = {} as Record<string, Player[]>;
    Object.keys(ROSTER_SLOTS).forEach(slot => {
      organized[slot] = wonPlayers.filter(p => p.slotType === slot);
    });
    return organized;
  }, [wonPlayers]);

  const filteredTargets = useMemo(() => {
    let targets = suggestedTargets;
    
    if (searchTerm) {
      targets = targets.filter(t => 
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.position.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (['QB', 'RB', 'WR', 'TE', 'DST'].includes(activeTab)) {
      targets = targets.filter(t => t.position === activeTab);
    }

    if (filterTier !== null) targets = targets.filter(t => t.tier === filterTier);
    if (filterSleeper !== null) {
      targets = filterSleeper ? targets.filter(t => t.sleep === true) : targets.filter(t => !t.sleep);
    }
    
    return targets;
  }, [suggestedTargets, searchTerm, activeTab, filterTier, filterSleeper]);

  const totalPercentage = Object.values(strategy).reduce((sum, s) => sum + s.percentage, 0);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 max-w-md mx-auto relative">
      {/* Price Modal */}
      {showPriceModal && modalPlayer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-sm">
            <h3 className="mb-4">Add Player</h3>
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <span>{modalPlayer.name}</span>
                <span className="bg-gray-700 px-2 py-1 rounded text-xs">{modalPlayer.position}</span>
              </div>
              <div className="text-sm text-gray-400">Target: ${modalPlayer.targetPrice}</div>
            </div>
            
            <div className="mb-6">
              <label className="block text-sm mb-2">Final Price</label>
              <input
                type="number"
                value={modalPrice}
                onChange={(e) => setModalPrice(e.target.value)}
                className="w-full bg-gray-700 px-3 py-2 rounded"
                autoFocus
              />
            </div>
            
            <div className="flex gap-2">
              <button onClick={cancelModal} className="flex-1 bg-gray-600 hover:bg-gray-700 py-2 rounded">
                Cancel
              </button>
              <button
                onClick={confirmAddPlayer}
                className="flex-1 bg-green-600 hover:bg-green-700 py-2 rounded"
                disabled={!modalPrice}
              >
                Add @ ${modalPrice}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-center mb-4">Draft Tracker</h1>
        
        {/* Budget */}
        <div className="bg-gray-800 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <span>Budget:</span>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(parseInt(e.target.value) || 0)}
              className="bg-gray-700 px-2 py-1 rounded w-20 text-center"
            />
          </div>
          
          {/* Summary Metrics */}
          <div className="grid grid-cols-2 gap-4 text-sm mb-4">
            <div><div className="text-gray-400">Spent</div><div className="text-red-400">${totalSpent}</div></div>
            <div><div className="text-gray-400">Remaining</div><div className="text-green-400">${remaining}</div></div>
            <div><div className="text-gray-400">Slots Left</div><div>{slotsLeft}/{totalSlots}</div></div>
            <div><div className="text-gray-400">Avg/Slot</div><div>${avgPerSlot.toFixed(1)}</div></div>
          </div>

          {/* Positional Spending Breakdown */}
          <div>
            <div className="text-sm text-gray-400 mb-2">Spending by Position</div>
            <div className="space-y-1 text-sm">
              {POSITIONS.map(position => {
                const actual = strategyCalculations.actualSpending[position];
                const target = strategyCalculations.adjustedBudgets[position];
                const variance = strategyCalculations.variance[position];
                const isOverBudget = variance > 0;
                
                return (
                  <div key={position} className="flex justify-between items-center">
                    <span className="bg-gray-700 px-2 py-1 rounded text-xs">{position}</span>
                    <div className="flex items-center gap-2">
                      <span>${actual}</span>
                      <span className="text-gray-500 text-xs">/ ${target}</span>
                      {variance !== 0 && (
                        <span className={`text-xs ${isOverBudget ? 'text-red-400' : 'text-green-400'}`}>
                          ({isOverBudget ? '+' : ''}${variance})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-1 mb-4 text-sm">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1 rounded ${
              activeTab === tab ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Search */}
      {(activeTab === 'TARGETS' || activeTab === 'ALL' || POSITIONS.includes(activeTab as Position)) && (
        <input
          type="text"
          placeholder="Search players..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-gray-800 px-4 py-2 rounded mb-4"
        />
      )}

      {/* Filter Toggles */}
      {(activeTab === 'TARGETS' || activeTab === 'ALL' || POSITIONS.includes(activeTab as Position)) && (
        <div className="mb-4">
          <div className="mb-3">
            <div className="text-sm text-gray-400 mb-2">Filter by Tier</div>
            <div className="flex gap-1 flex-wrap">
              <button
                onClick={() => setFilterTier(null)}
                className={`px-2 py-1 rounded text-xs ${filterTier === null ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'}`}
              >
                All
              </button>
              {[1, 2, 3, 4, 5].map(tier => (
                <button
                  key={tier}
                  onClick={() => setFilterTier(filterTier === tier ? null : tier)}
                  className={`px-2 py-1 rounded text-xs ${
                    filterTier === tier ? getTierColor(tier) + ' text-white' : 'bg-gray-700 text-gray-300'
                  }`}
                >
                  T{tier}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-3">
            <div className="text-sm text-gray-400 mb-2">Filter by Status</div>
            <div className="flex gap-1">
              <button
                onClick={() => setFilterSleeper(null)}
                className={`px-2 py-1 rounded text-xs ${filterSleeper === null ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'}`}
              >
                All
              </button>
              <button
                onClick={() => setFilterSleeper(filterSleeper === true ? null : true)}
                className={`px-2 py-1 rounded text-xs ${filterSleeper === true ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300'}`}
              >
                💤 Sleepers
              </button>
              <button
                onClick={() => setFilterSleeper(filterSleeper === false ? null : false)}
                className={`px-2 py-1 rounded text-xs ${filterSleeper === false ? 'bg-gray-600 text-white' : 'bg-gray-700 text-gray-300'}`}
              >
                Standard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="space-y-4">
        {/* Strategy View */}
        {activeTab === 'STRATEGY' && (
          <div>
            <h3 className="mb-3">Draft Strategy</h3>
            
            <div className="bg-gray-800 rounded-lg p-4 mb-4">
              <h4 className="mb-3">Budget Allocation</h4>
              <div className="space-y-3">
                {POSITIONS.map(position => (
                  <div key={position} className="flex items-center gap-3">
                    <span className="bg-gray-700 px-2 py-1 rounded text-xs w-12 text-center">{position}</span>
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={strategy[position].percentage}
                        onChange={(e) => setStrategy(prev => ({
                          ...prev,
                          [position]: { ...prev[position], percentage: parseInt(e.target.value) || 0 }
                        }))}
                        className="bg-gray-700 px-2 py-1 rounded w-16 text-center"
                      />
                      <span className="text-sm text-gray-400">%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-400">Priority:</span>
                      <select
                        value={strategy[position].priority}
                        onChange={(e) => setStrategy(prev => ({
                          ...prev,
                          [position]: { ...prev[position], priority: parseInt(e.target.value) }
                        }))}
                        className="bg-gray-700 px-2 py-1 rounded text-sm"
                      >
                        <option value={1}>1 (High)</option>
                        <option value={2}>2</option>
                        <option value={3}>3</option>
                        <option value={4}>4</option>
                        <option value={5}>5 (Low)</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-3 pt-3 border-t border-gray-700">
                <div className={`text-sm ${totalPercentage === 100 ? 'text-green-400' : 'text-red-400'}`}>
                  Total: {totalPercentage}% {totalPercentage !== 100 && '(Must equal 100%)'}
                </div>
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-4">
              <h4 className="mb-3">Budget Analysis</h4>
              <div className="space-y-3">
                {POSITIONS.map(position => {
                  const { actualSpending, targetSpending, variance, adjustedBudgets } = strategyCalculations;
                  const actual = actualSpending[position];
                  const originalTarget = targetSpending[position];
                  const adjustedTarget = adjustedBudgets[position];
                  const isOverBudget = variance[position] > 0;
                  const isAdjusted = originalTarget !== adjustedTarget;
                  
                  return (
                    <div key={position} className="bg-gray-700 rounded p-3">
                      <div className="flex justify-between items-start mb-2">
                        <span className="bg-gray-600 px-2 py-1 rounded text-xs">{position}</span>
                        <div className="text-right text-sm">
                          <div>Spent: ${actual}</div>
                          <div className={isAdjusted ? 'text-orange-400' : 'text-gray-400'}>
                            Budget: ${adjustedTarget}
                            {isAdjusted && (
                              <span className="text-xs text-gray-500 block">(was ${originalTarget})</span>
                            )}
                          </div>
                          <div className={`${isOverBudget ? 'text-red-400' : actual === 0 ? 'text-gray-400' : 'text-green-400'}`}>
                            {actual === 0 ? 'No spending' : 
                             isOverBudget ? `Over by $${variance[position]}` : 
                             `Under by $${Math.abs(variance[position])}`}
                          </div>
                        </div>
                      </div>
                      
                      <div className="w-full bg-gray-600 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${
                            isOverBudget ? 'bg-red-400' : actual === 0 ? 'bg-gray-500' : 'bg-green-400'
                          }`}
                          style={{ width: `${Math.min(100, (actual / Math.max(adjustedTarget, actual)) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              
              {strategyCalculations.totalOverspent > 0 && (
                <div className="mt-4 p-3 bg-red-900/30 border border-red-700 rounded">
                  <div className="text-sm text-red-400">⚠️ Total overspending: ${strategyCalculations.totalOverspent}</div>
                  <div className="text-xs text-gray-400 mt-1">Budgets for other positions have been adjusted based on priority.</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Targets View */}
        {(activeTab === 'TARGETS' || activeTab === 'ALL' || POSITIONS.includes(activeTab as Position)) && (
          <div>
            <h3 className="mb-3">Suggested Targets</h3>
            
            {/* Quick Add - Collapsible */}
            <div className="bg-gray-800 rounded-lg mb-4">
              <button
                onClick={() => setQuickAddCollapsed(!quickAddCollapsed)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <span className="text-orange-400">Quick Add (Direct to Roster)</span>
                <span className={`transform transition-transform ${quickAddCollapsed ? 'rotate-0' : 'rotate-180'}`}>▼</span>
              </button>
              
              {!quickAddCollapsed && (
                <div className="px-4 pb-4">
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Player name"
                      value={quickAddName}
                      onChange={(e) => setQuickAddName(e.target.value)}
                      className="flex-1 bg-gray-700 px-3 py-2 rounded"
                    />
                    <select
                      value={quickAddPosition}
                      onChange={(e) => setQuickAddPosition(e.target.value as Position)}
                      className="bg-gray-700 px-3 py-2 rounded"
                    >
                      {POSITIONS.map(pos => <option key={pos} value={pos}>{pos}</option>)}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="Price"
                      value={quickAddPrice}
                      onChange={(e) => setQuickAddPrice(e.target.value)}
                      className="flex-1 bg-gray-700 px-3 py-2 rounded"
                    />
                    <button
                      onClick={handleQuickAdd}
                      className="bg-orange-600 hover:bg-orange-700 px-4 py-2 rounded"
                      disabled={!quickAddName || !quickAddPrice}
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Targets List */}
            {filteredTargets.length === 0 ? (
              <div className="text-gray-500 text-center py-8">
                {searchTerm || filterTier !== null || filterSleeper !== null ? 'No targets match your filters' : 'All targets have been drafted'}
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                {filteredTargets.map(target => (
                  <div key={target.id} className="bg-gray-800 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span>{target.name}</span>
                          <span className="bg-gray-700 px-2 py-1 rounded text-xs">{target.position}</span>
                          {target.tier && (
                            <span className={`px-2 py-1 rounded text-xs text-white ${getTierColor(target.tier)}`}>T{target.tier}</span>
                          )}
                          {target.sleep && <span className="px-2 py-1 rounded text-xs bg-purple-600 text-white">💤</span>}
                        </div>
                        {target.notes && <div className="text-sm text-gray-400 mt-1">{target.notes}</div>}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openPriceModal(target.name, target.position, target.targetPrice, target.id)}
                          className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm"
                        >
                          Add @ ${target.targetPrice}
                        </button>
                        <button
                          onClick={() => setSuggestedTargets(prev => prev.filter(t => t.id !== target.id))}
                          className="bg-red-600 hover:bg-red-700 px-2 py-1 rounded text-xs"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* CSV Import */}
            <div className="bg-gray-800 rounded-lg p-4 mb-4">
              <h4 className="mb-3">Import from CSV</h4>
              <div className="space-y-3">
                <div className="text-sm text-gray-400">
                  Format: Name, Position, Target Price, Notes, Tier (1-5), Sleep (true/false)
                  <br />Example: "Josh Allen, QB, 35, Elite dual-threat, 1, false"
                </div>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleCsvImport}
                  className="w-full bg-gray-700 px-3 py-2 rounded text-sm file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-600 file:text-white file:cursor-pointer hover:file:bg-blue-700"
                />
                {csvImportStatus && (
                  <div className={`text-sm ${csvImportStatus.includes('successfully') ? 'text-green-400' : 'text-red-400'}`}>
                    {csvImportStatus}
                  </div>
                )}
              </div>
            </div>

            {/* Add Target */}
            <div className="bg-gray-800 rounded-lg p-4">
              <h4 className="mb-3">Add Target</h4>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Player name"
                    value={addTargetName}
                    onChange={(e) => setAddTargetName(e.target.value)}
                    className="flex-1 bg-gray-700 px-3 py-2 rounded"
                  />
                  <select
                    value={addTargetPosition}
                    onChange={(e) => setAddTargetPosition(e.target.value as Position)}
                    className="bg-gray-700 px-3 py-2 rounded"
                  >
                    {POSITIONS.map(pos => <option key={pos} value={pos}>{pos}</option>)}
                  </select>
                </div>
                <input
                  type="number"
                  placeholder="Target price"
                  value={addTargetPrice}
                  onChange={(e) => setAddTargetPrice(e.target.value)}
                  className="w-full bg-gray-700 px-3 py-2 rounded"
                />
                <input
                  type="text"
                  placeholder="Notes (optional)"
                  value={addTargetNotes}
                  onChange={(e) => setAddTargetNotes(e.target.value)}
                  className="w-full bg-gray-700 px-3 py-2 rounded"
                />
                <div className="flex gap-2">
                  <select
                    value={addTargetTier}
                    onChange={(e) => setAddTargetTier(e.target.value ? parseInt(e.target.value) : '')}
                    className="flex-1 bg-gray-700 px-3 py-2 rounded"
                  >
                    <option value="">Tier (optional)</option>
                    {[1,2,3,4,5].map(t => <option key={t} value={t}>Tier {t}</option>)}
                  </select>
                  <label className="flex items-center gap-2 bg-gray-700 px-3 py-2 rounded">
                    <input
                      type="checkbox"
                      checked={addTargetSleep}
                      onChange={(e) => setAddTargetSleep(e.target.checked)}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">💤 Sleeper</span>
                  </label>
                </div>
                <button
                  onClick={addTarget}
                  className="w-full bg-blue-600 hover:bg-blue-700 py-2 rounded"
                  disabled={!addTargetName || !addTargetPrice}
                >
                  Add to Targets
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Roster View */}
        {activeTab === 'ROSTER' && (
          <div>
            <h3 className="mb-3">Roster</h3>
            <div className="space-y-4">
              {Object.entries(ROSTER_SLOTS).map(([slotType, maxCount]) => {
                const players = rosterBySlot[slotType] || [];
                const slotTotal = players.reduce((sum, p) => sum + p.price, 0);
                
                return (
                  <div key={slotType} className="bg-gray-800 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <h4>{slotType} ({players.length}/{maxCount})</h4>
                      <span className="text-sm text-gray-400">${slotTotal}</span>
                    </div>
                    
                    {players.length === 0 ? (
                      <div className="text-gray-500 text-sm">Empty</div>
                    ) : (
                      <div className="space-y-2">
                        {players.map(player => (
                          <div key={player.id} className="flex justify-between items-center bg-gray-700 rounded p-2">
                            <div>
                              <span>{player.name}</span>
                              <span className="text-sm text-gray-400 ml-2">({player.position})</span>
                              {player.originalTargetId && <span className="text-xs text-blue-400 ml-2">📋</span>}
                            </div>
                            <div className="flex items-center gap-2">
                              <span>${player.price}</span>
                              <button
                                onClick={() => removePlayer(player.id)}
                                className="bg-red-600 hover:bg-red-700 px-2 py-1 rounded text-xs"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="bg-gray-800 rounded-lg p-4">
          <h4 className="mb-2">Notes</h4>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="League tendencies, reminders..."
            className="w-full bg-gray-700 px-3 py-2 rounded h-24 resize-none"
          />
        </div>

        {/* Reset Button */}
        <button onClick={handleReset} className="w-full bg-red-600 hover:bg-red-700 py-3 rounded">
          Reset All Data
        </button>
      </div>
    </div>
  );
}