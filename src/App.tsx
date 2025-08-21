import { useState, useEffect, useRef, useMemo } from 'react';
import { Position, SlotType, Tab, SubTab, Target, Won, Strategy, POSITIONS, MAIN_TABS, SUB_TABS, ROSTER_SLOTS, DEFAULT_STRATEGY } from './types';
import { SUGGESTED_TARGETS } from './suggestedTargets';
import { MOCK_INSULTS, FAKE_STATS, POWER_RANKINGS, DRAFT_BINGO_ITEMS } from './mockData';

function App() {
  const [budget, setBudget] = useState(200);
  const [wonPlayers, setWonPlayers] = useState<Won[]>([]);
  const [notes, setNotes] = useState('');
  const [mainTab, setMainTab] = useState<Tab>('DRAFT_TRACKER');
  const [activeTab, setActiveTab] = useState<SubTab>('ALL');
  const [targets, setTargets] = useState<Target[]>([]);
  const [strategy, setStrategy] = useState<Strategy>(DEFAULT_STRATEGY);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [modalTarget, setModalTarget] = useState<Target | null>(null);
  const [modalPrice, setModalPrice] = useState('');
  const [addTargetForm, setAddTargetForm] = useState({ 
    name: '', 
    pos: 'RB' as Position, 
    target: '', 
    notes: '', 
    tier: '' as number | '', 
    sleeper: false 
  });
  const [quickAddForm, setQuickAddForm] = useState({ name: '', pos: 'RB' as Position, price: '' });
  const [quickAddCollapsed, setQuickAddCollapsed] = useState(true);
  const modalInputRef = useRef<HTMLInputElement>(null);
  const [toastMessage, setToastMessage] = useState('');
  const [tierFilter, setTierFilter] = useState<number | null>(null);
  const [sleeperFilter, setSleeperFilter] = useState<boolean | null>(null);
  
  // Mock Opponents state
  const [currentInsult, setCurrentInsult] = useState(MOCK_INSULTS[0]);
  const [mockCount, setMockCount] = useState(0);

  useEffect(() => {
    const savedBudget = localStorage.getItem('draft_budget');
    const savedWon = localStorage.getItem('draft_won');
    const savedNotes = localStorage.getItem('draft_notes');
    const savedTab = localStorage.getItem('draft_tab');
    const savedMainTab = localStorage.getItem('draft_main_tab');
    const savedTargets = localStorage.getItem('draft_targets');
    const savedStrategy = localStorage.getItem('draft_strategy');
    const savedQuickAddCollapsed = localStorage.getItem('draft_quick_add_collapsed');
    const savedTierFilter = localStorage.getItem('draft_tier_filter');
    const savedSleeperFilter = localStorage.getItem('draft_sleeper_filter');
    const savedVersion = localStorage.getItem('draft_version');

    try {
      if (savedVersion === '1') {
        if (savedBudget) setBudget(parseInt(savedBudget));
        if (savedWon) setWonPlayers(JSON.parse(savedWon));
        if (savedNotes) setNotes(savedNotes);
        if (savedTab) setActiveTab(savedTab as SubTab);
        if (savedMainTab) setMainTab(savedMainTab as Tab);
        if (savedTargets) {
          const parsedTargets = JSON.parse(savedTargets);
          setTargets(parsedTargets.length > 0 ? parsedTargets : SUGGESTED_TARGETS);
        } else {
          setTargets(SUGGESTED_TARGETS);
        }
        if (savedStrategy) setStrategy(JSON.parse(savedStrategy));
        if (savedQuickAddCollapsed !== null) setQuickAddCollapsed(JSON.parse(savedQuickAddCollapsed));
        if (savedTierFilter !== null) setTierFilter(JSON.parse(savedTierFilter));
        if (savedSleeperFilter !== null) setSleeperFilter(JSON.parse(savedSleeperFilter));
      } else {
        setTargets(SUGGESTED_TARGETS);
        localStorage.setItem('draft_version', '1');
      }
    } catch (error) {
      console.error('Error loading from localStorage:', error);
      showToast('Data corrupted, resetting to defaults');
      resetAll();
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('draft_budget', budget.toString());
  }, [budget]);

  useEffect(() => {
    localStorage.setItem('draft_won', JSON.stringify(wonPlayers));
  }, [wonPlayers]);

  useEffect(() => {
    localStorage.setItem('draft_notes', notes);
  }, [notes]);

  useEffect(() => {
    localStorage.setItem('draft_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem('draft_targets', JSON.stringify(targets));
  }, [targets]);

  useEffect(() => {
    localStorage.setItem('draft_strategy', JSON.stringify(strategy));
  }, [strategy]);

  useEffect(() => {
    localStorage.setItem('draft_main_tab', mainTab);
  }, [mainTab]);

  useEffect(() => {
    localStorage.setItem('draft_quick_add_collapsed', JSON.stringify(quickAddCollapsed));
  }, [quickAddCollapsed]);

  useEffect(() => {
    localStorage.setItem('draft_tier_filter', JSON.stringify(tierFilter));
  }, [tierFilter]);

  useEffect(() => {
    localStorage.setItem('draft_sleeper_filter', JSON.stringify(sleeperFilter));
  }, [sleeperFilter]);

  useEffect(() => {
    if (showPriceModal && modalInputRef.current) {
      modalInputRef.current.focus();
      modalInputRef.current.select();
    }
  }, [showPriceModal]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const resetAll = () => {
    setBudget(200);
    setWonPlayers([]);
    setNotes('');
    setActiveTab('ALL');
    setTargets(SUGGESTED_TARGETS);
    setStrategy(DEFAULT_STRATEGY);
    localStorage.setItem('draft_version', '1');
  };

  const totalSpent = useMemo(() => wonPlayers.reduce((sum, p) => sum + p.price, 0), [wonPlayers]);
  const remaining = budget - totalSpent;
  const totalSlots = Object.values(ROSTER_SLOTS).reduce((sum, count) => sum + count, 0);
  const slotsLeft = totalSlots - wonPlayers.length;
  const avgPerSlot = slotsLeft > 0 ? Math.floor(remaining / slotsLeft) : 0;

  const positionSpending = useMemo(() => {
    const spending: Record<Position, number> = { QB: 0, RB: 0, WR: 0, TE: 0, DST: 0 };
    wonPlayers.forEach(p => {
      spending[p.pos] += p.price;
    });
    return spending;
  }, [wonPlayers]);

  const adjustedTargets = useMemo(() => {
    const allocations = { ...strategy.alloc };
    const priorities = Object.entries(strategy.priority).sort((a, b) => a[1] - b[1]);
    
    let totalOverspend = 0;
    POSITIONS.forEach(pos => {
      const targetSpend = Math.round((allocations[pos] / 100) * budget);
      const actualSpend = positionSpending[pos];
      const overspend = Math.max(0, actualSpend - targetSpend);
      totalOverspend += overspend;
    });

    if (totalOverspend > 0) {
      const underspentPositions = priorities.filter(([pos]) => {
        const targetSpend = Math.round((allocations[pos as Position] / 100) * budget);
        return positionSpending[pos as Position] < targetSpend;
      });

      if (underspentPositions.length > 0) {
        const reductionPerPosition = Math.round(totalOverspend / underspentPositions.length);
        underspentPositions.forEach(([pos]) => {
          const targetSpend = Math.round((allocations[pos as Position] / 100) * budget);
          allocations[pos as Position] = Math.max(0, ((targetSpend - reductionPerPosition) / budget) * 100);
        });
      }
    }

    return allocations;
  }, [strategy, budget, positionSpending]);

  const autoSlot = (pos: Position): SlotType | null => {
    const slotCounts: Record<SlotType, number> = { QB: 0, RB: 0, WR: 0, TE: 0, DST: 0, FLEX: 0, BENCH: 0 };
    
    wonPlayers.forEach(p => {
      slotCounts[p.slot]++;
    });

    // Try native position first
    if (slotCounts[pos as SlotType] < ROSTER_SLOTS[pos as SlotType]) {
      return pos as SlotType;
    }

    // Try FLEX for RB/WR/TE
    if (['RB', 'WR', 'TE'].includes(pos) && slotCounts.FLEX < ROSTER_SLOTS.FLEX) {
      return 'FLEX';
    }

    // Try BENCH
    if (slotCounts.BENCH < ROSTER_SLOTS.BENCH) {
      return 'BENCH';
    }

    showToast(`No available slots for ${pos}. All positions filled.`);
    return null;
  };

  const addPlayer = (target: Target, price: number) => {
    if (slotsLeft === 0) {
      showToast('Roster is full! Cannot add more players.');
      return;
    }

    if (price < 1 || price > 200) {
      showToast('Price must be between $1 and $200');
      return;
    }

    if (price > remaining) {
      showToast('Not enough budget remaining!');
      return;
    }

    const existingPlayer = wonPlayers.find(p => p.name.toLowerCase() === target.name.toLowerCase());
    if (existingPlayer) {
      if (!confirm(`${target.name} is already on your roster. Add anyway?`)) {
        return;
      }
    }

    const slot = autoSlot(target.pos);
    if (!slot) return;

    const newPlayer: Won = {
      id: Date.now().toString(),
      name: target.name,
      pos: target.pos,
      price,
      slot,
      originalTargetId: target.id,
    };

    setWonPlayers([...wonPlayers, newPlayer]);
    setTargets(targets.filter(t => t.id !== target.id));
    setShowPriceModal(false);
    setModalTarget(null);
    setModalPrice('');
  };

  const quickAddPlayer = () => {
    const { name, pos, price } = quickAddForm;
    
    if (!name || !price) {
      showToast('Name and price are required');
      return;
    }

    const priceNum = parseInt(price);
    if (isNaN(priceNum) || priceNum < 1 || priceNum > 200) {
      showToast('Price must be between $1 and $200');
      return;
    }

    const tempTarget: Target = {
      id: `quick-${Date.now()}`,
      name,
      pos,
      target: priceNum,
    };

    addPlayer(tempTarget, priceNum);
    setQuickAddForm({ name: '', pos: 'RB', price: '' });
  };

  const removePlayer = (playerId: string) => {
    const player = wonPlayers.find(p => p.id === playerId);
    if (!player) return;

    setWonPlayers(wonPlayers.filter(p => p.id !== playerId));
    
    // Restore to targets if it was originally from targets
    if (player.originalTargetId) {
      const wasFromTargets = !player.originalTargetId.startsWith('quick-');
      if (wasFromTargets) {
        // Create a target from the player info
        const restoredTarget: Target = {
          id: player.originalTargetId,
          name: player.name,
          pos: player.pos,
          target: player.price,
        };
        setTargets([...targets, restoredTarget]);
      }
    }
  };

  const openPriceModal = (target: Target) => {
    setModalTarget(target);
    setModalPrice(target.target.toString());
    setShowPriceModal(true);
  };

  const handleModalSubmit = () => {
    if (modalTarget && modalPrice) {
      const price = parseInt(modalPrice);
      if (!isNaN(price)) {
        addPlayer(modalTarget, price);
      }
    }
  };

  const handleModalKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleModalSubmit();
    } else if (e.key === 'Escape') {
      setShowPriceModal(false);
      setModalTarget(null);
      setModalPrice('');
    }
  };

  const addNewTarget = () => {
    const { name, pos, target: targetPrice, notes, tier, sleeper } = addTargetForm;
    
    if (!name || !targetPrice) {
      showToast('Name and target price are required');
      return;
    }

    const price = parseInt(targetPrice);
    if (isNaN(price) || price < 1 || price > 200) {
      showToast('Target price must be between $1 and $200');
      return;
    }

    const newTarget: Target = {
      id: `custom-${Date.now()}`,
      name,
      pos,
      target: price,
      notes: notes || undefined,
      tier: tier ? Number(tier) : undefined,
      sleeper: sleeper || undefined,
    };

    setTargets([...targets, newTarget]);
    setAddTargetForm({ name: '', pos: 'RB', target: '', notes: '', tier: '', sleeper: false });
    showToast('Target added successfully');
  };

  const handleStrategyChange = (pos: Position, percentage: number) => {
    const newAlloc = { ...strategy.alloc, [pos]: percentage };
    const total = Object.values(newAlloc).reduce((sum, val) => sum + val, 0);
    
    if (total > 100) {
      showToast('Total allocation cannot exceed 100%');
      return;
    }
    
    setStrategy({ ...strategy, alloc: newAlloc });
  };

  const filteredTargets = useMemo(() => {
    let filtered = targets;
    
    if (searchTerm) {
      filtered = filtered.filter(t => 
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.pos.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (activeTab !== 'ALL' && activeTab !== 'TARGETS' && activeTab !== 'ROSTER' && activeTab !== 'STRATEGY') {
      filtered = filtered.filter(t => t.pos === activeTab);
    }

    if (tierFilter !== null) {
      filtered = filtered.filter(t => t.tier === tierFilter);
    }

    if (sleeperFilter !== null) {
      if (sleeperFilter) {
        filtered = filtered.filter(t => t.sleeper === true);
      } else {
        filtered = filtered.filter(t => !t.sleeper);
      }
    }
    
    return filtered.sort((a, b) => {
      const posOrder = ['QB', 'RB', 'WR', 'TE', 'DST'];
      const posCompare = posOrder.indexOf(a.pos) - posOrder.indexOf(b.pos);
      if (posCompare !== 0) return posCompare;
      if (a.target !== b.target) return b.target - a.target;
      return a.name.localeCompare(b.name);
    });
  }, [targets, searchTerm, activeTab, tierFilter, sleeperFilter]);

  const exportRoster = () => {
    const csv = ['Name,Position,Price,Slot'];
    wonPlayers.forEach(p => {
      csv.push(`${p.name},${p.pos},${p.price},${p.slot}`);
    });
    
    const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'roster.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Roster exported successfully');
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n').filter(line => line.trim());
      const newTargets: Target[] = [];
      
      lines.forEach((line, index) => {
        if (index === 0 && line.toLowerCase().includes('name')) return;
        
        const [name, pos, targetPrice, notes, tier, sleeper] = line.split(',').map(s => s.trim());
        if (name && pos && targetPrice) {
          const price = parseInt(targetPrice);
          if (!isNaN(price) && POSITIONS.includes(pos.toUpperCase() as Position)) {
            newTargets.push({
              id: `import-${Date.now()}-${index}`,
              name,
              pos: pos.toUpperCase() as Position,
              target: price,
              notes: notes || undefined,
              tier: tier ? parseInt(tier) : undefined,
              sleeper: sleeper?.toLowerCase() === 'true' || undefined,
            });
          }
        }
      });
      
      if (newTargets.length > 0) {
        setTargets([...targets, ...newTargets]);
        showToast(`Imported ${newTargets.length} targets`);
      } else {
        showToast('No valid targets found in CSV');
      }
    };
    
    reader.readAsText(file);
    e.target.value = '';
  };

  const generateInsult = () => {
    const randomInsult = MOCK_INSULTS[Math.floor(Math.random() * MOCK_INSULTS.length)];
    setCurrentInsult(randomInsult);
    setMockCount(prev => prev + 1);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Big Beautiful Team - Fantasy Football Roast',
        text: `"${currentInsult}" - Get roasted by the soon-to-be fantasy champion!`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(`"${currentInsult}" - Get roasted by Big Beautiful Team!`);
      showToast('Roast copied to clipboard!');
    }
  };

  const totalAllocation = Object.values(strategy.alloc).reduce((sum, val) => sum + val, 0);

  const getTierColor = (tier?: number) => {
    if (!tier) return '';
    switch (tier) {
      case 1: return 'bg-purple-600';
      case 2: return 'bg-blue-600';
      case 3: return 'bg-green-600';
      case 4: return 'bg-yellow-600';
      case 5: return 'bg-red-600';
      default: return 'bg-gray-600';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {toastMessage && (
        <div className="fixed top-4 right-4 bg-blue-600 px-4 py-2 rounded-lg shadow-lg z-50 animate-pulse">
          {toastMessage}
        </div>
      )}

      {showPriceModal && modalTarget && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold mb-4">Add Player</h3>
            <div className="mb-4">
              <p className="text-sm text-gray-400">Player</p>
              <p className="text-lg">{modalTarget.name} ({modalTarget.pos})</p>
            </div>
            <div className="mb-4">
              <p className="text-sm text-gray-400">Target vs Final</p>
              <p className="text-lg">${modalTarget.target} → ${modalPrice || '0'}</p>
            </div>
            <input
              ref={modalInputRef}
              type="number"
              value={modalPrice}
              onChange={(e) => setModalPrice(e.target.value)}
              onKeyDown={handleModalKeyDown}
              className="w-full px-3 py-2 bg-gray-700 rounded mb-4"
              min="1"
              max="200"
              required
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowPriceModal(false);
                  setModalTarget(null);
                  setModalPrice('');
                }}
                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleModalSubmit}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 rounded transition-colors"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Tab Navigation */}
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-md mx-auto flex">
          {MAIN_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setMainTab(tab)}
              className={`flex-1 py-3 text-center font-medium transition-colors ${
                mainTab === tab 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
            >
              {tab === 'DRAFT_TRACKER' ? '🏈 Draft Tracker' : '👑 Mock Opponents'}
            </button>
          ))}
        </div>
      </div>

      {mainTab === 'DRAFT_TRACKER' ? (
        <>
          <div className="sticky top-0 bg-gray-900 border-b border-gray-800 z-30">
            <div className="max-w-md mx-auto p-4">
              <div className="grid grid-cols-4 gap-2 text-center mb-3">
                <div>
                  <p className="text-xs text-gray-400">Spent</p>
                  <p className="text-lg font-semibold text-red-400">${totalSpent}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Remaining</p>
                  <p className="text-lg font-semibold text-green-400">${remaining}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Slots Left</p>
                  <p className="text-lg font-semibold">{slotsLeft}/{totalSlots}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Avg $/Slot</p>
                  <p className="text-lg font-semibold">${avgPerSlot}</p>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2 text-xs">
                {POSITIONS.map(pos => {
                  const spent = positionSpending[pos];
                  const target = Math.round((adjustedTargets[pos] / 100) * budget);
                  const variance = spent - target;
                  return (
                    <div key={pos} className="text-center">
                      <p className="font-semibold">{pos}</p>
                      <p>${spent}</p>
                      <p className="text-gray-400">{Math.round((spent / budget) * 100)}%</p>
                      <p className={variance > 0 ? 'text-red-400' : variance < 0 ? 'text-green-400' : 'text-gray-400'}>
                        {variance > 0 ? '+' : ''}{variance !== 0 ? `$${variance}` : '—'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="max-w-md mx-auto p-4">
            {/* Sub Tab Navigation - Stacked */}
            <div className="mb-4">
              <div className="grid grid-cols-3 gap-1 mb-1">
                {SUB_TABS.slice(0, 3).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-2 rounded text-sm ${
                      activeTab === tab 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1 mb-1">
                {SUB_TABS.slice(3, 6).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-2 rounded text-sm ${
                      activeTab === tab 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {SUB_TABS.slice(6).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-2 rounded text-sm ${
                      activeTab === tab 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {(activeTab === 'ALL' || activeTab === 'TARGETS' || POSITIONS.includes(activeTab as Position)) && (
              <>
                {/* Collapsible Quick Add */}
                <div className="bg-orange-500 bg-opacity-20 border border-orange-500 rounded-lg mb-4">
                  <button
                    onClick={() => setQuickAddCollapsed(!quickAddCollapsed)}
                    className="w-full flex items-center justify-between p-4 text-orange-400 hover:bg-orange-500 hover:bg-opacity-10 transition-colors"
                  >
                    <span className="font-medium">Quick Add (Direct to Roster)</span>
                    <span className={`transform transition-transform ${quickAddCollapsed ? '' : 'rotate-180'}`}>▼</span>
                  </button>
                  
                  {!quickAddCollapsed && (
                    <div className="p-4 pt-0">
                      <div className="flex gap-2 mb-2">
                        <input
                          type="text"
                          placeholder="Player name"
                          value={quickAddForm.name}
                          onChange={(e) => setQuickAddForm({ ...quickAddForm, name: e.target.value })}
                          className="flex-1 px-3 py-2 bg-gray-800 rounded"
                        />
                        <select
                          value={quickAddForm.pos}
                          onChange={(e) => setQuickAddForm({ ...quickAddForm, pos: e.target.value as Position })}
                          className="px-3 py-2 bg-gray-800 rounded"
                        >
                          {POSITIONS.map(pos => (
                            <option key={pos} value={pos}>{pos}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="Price"
                          value={quickAddForm.price}
                          onChange={(e) => setQuickAddForm({ ...quickAddForm, price: e.target.value })}
                          className="flex-1 px-3 py-2 bg-gray-800 rounded"
                        />
                        <button
                          onClick={quickAddPlayer}
                          className="px-6 py-2 bg-orange-600 hover:bg-orange-700 rounded transition-colors"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <input
                  type="text"
                  placeholder="Search players..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-800 rounded mb-4"
                />

                {/* Filters */}
                <div className="mb-4 space-y-3">
                  <div>
                    <p className="text-sm text-gray-400 mb-2">Filter by Tier</p>
                    <div className="flex gap-1">
                      <button
                        onClick={() => setTierFilter(null)}
                        className={`px-3 py-1 rounded text-xs ${
                          tierFilter === null ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'
                        }`}
                      >
                        All
                      </button>
                      {[1, 2, 3, 4, 5].map(tier => (
                        <button
                          key={tier}
                          onClick={() => setTierFilter(tierFilter === tier ? null : tier)}
                          className={`px-3 py-1 rounded text-xs ${
                            tierFilter === tier ? getTierColor(tier) + ' text-white' : 'bg-gray-700 text-gray-300'
                          }`}
                        >
                          T{tier}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-sm text-gray-400 mb-2">Filter by Status</p>
                    <div className="flex gap-1">
                      <button
                        onClick={() => setSleeperFilter(null)}
                        className={`px-3 py-1 rounded text-xs ${
                          sleeperFilter === null ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'
                        }`}
                      >
                        All
                      </button>
                      <button
                        onClick={() => setSleeperFilter(true)}
                        className={`px-3 py-1 rounded text-xs ${
                          sleeperFilter === true ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300'
                        }`}
                      >
                        💤 Sleepers
                      </button>
                      <button
                        onClick={() => setSleeperFilter(false)}
                        className={`px-3 py-1 rounded text-xs ${
                          sleeperFilter === false ? 'bg-gray-600 text-white' : 'bg-gray-700 text-gray-300'
                        }`}
                      >
                        Standard
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2 mb-4">
                  {filteredTargets.map(target => (
                    <div
                      key={target.id}
                      className="bg-gray-800 p-3 rounded flex items-center justify-between"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{target.name}</span>
                          <span className="text-xs bg-gray-700 px-2 py-1 rounded">{target.pos}</span>
                          {target.tier && (
                            <span className={`text-xs px-2 py-1 rounded text-white ${getTierColor(target.tier)}`}>
                              T{target.tier}
                            </span>
                          )}
                          {target.sleeper && (
                            <span className="text-xs px-2 py-1 rounded bg-purple-600 text-white">💤</span>
                          )}
                        </div>
                        {target.notes && <p className="text-xs text-gray-400 mt-1">{target.notes}</p>}
                      </div>
                      <button
                        onClick={() => openPriceModal(target)}
                        className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-sm transition-colors"
                      >
                        Add @ ${target.target}
                      </button>
                    </div>
                  ))}
                </div>

                {activeTab === 'TARGETS' && (
                  <>
                    <div className="bg-gray-800 p-4 rounded mb-4">
                      <h3 className="font-semibold mb-3">Add Target</h3>
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Player name"
                          value={addTargetForm.name}
                          onChange={(e) => setAddTargetForm({ ...addTargetForm, name: e.target.value })}
                          className="w-full px-3 py-2 bg-gray-700 rounded"
                        />
                        <div className="flex gap-2">
                          <select
                            value={addTargetForm.pos}
                            onChange={(e) => setAddTargetForm({ ...addTargetForm, pos: e.target.value as Position })}
                            className="px-3 py-2 bg-gray-700 rounded"
                          >
                            {POSITIONS.map(pos => (
                              <option key={pos} value={pos}>{pos}</option>
                            ))}
                          </select>
                          <input
                            type="number"
                            placeholder="Target price"
                            value={addTargetForm.target}
                            onChange={(e) => setAddTargetForm({ ...addTargetForm, target: e.target.value })}
                            className="flex-1 px-3 py-2 bg-gray-700 rounded"
                            min="1"
                            max="200"
                          />
                        </div>
                        <input
                          type="text"
                          placeholder="Notes (optional)"
                          value={addTargetForm.notes}
                          onChange={(e) => setAddTargetForm({ ...addTargetForm, notes: e.target.value })}
                          className="w-full px-3 py-2 bg-gray-700 rounded"
                        />
                        <div className="flex gap-2">
                          <select
                            value={addTargetForm.tier}
                            onChange={(e) => setAddTargetForm({ ...addTargetForm, tier: e.target.value ? Number(e.target.value) : '' })}
                            className="flex-1 px-3 py-2 bg-gray-700 rounded"
                          >
                            <option value="">No Tier</option>
                            <option value="1">Tier 1</option>
                            <option value="2">Tier 2</option>
                            <option value="3">Tier 3</option>
                            <option value="4">Tier 4</option>
                            <option value="5">Tier 5</option>
                          </select>
                          <label className="flex items-center gap-2 px-3 py-2 bg-gray-700 rounded">
                            <input
                              type="checkbox"
                              checked={addTargetForm.sleeper}
                              onChange={(e) => setAddTargetForm({ ...addTargetForm, sleeper: e.target.checked })}
                            />
                            <span>💤 Sleeper</span>
                          </label>
                        </div>
                        <button
                          onClick={addNewTarget}
                          className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                        >
                          Add Target
                        </button>
                      </div>
                    </div>

                    <div className="bg-gray-800 p-4 rounded">
                      <h3 className="font-semibold mb-3">Import Targets CSV</h3>
                      <p className="text-xs text-gray-400 mb-2">Format: Name, Position, Target Price, Notes, Tier, Sleeper</p>
                      <input
                        type="file"
                        accept=".csv"
                        onChange={handleImportCSV}
                        className="w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                      />
                    </div>
                  </>
                )}
              </>
            )}

            {activeTab === 'ROSTER' && (
              <div className="space-y-4">
                {Object.entries(ROSTER_SLOTS).map(([slot, max]) => {
                  const slotPlayers = wonPlayers.filter(p => p.slot === slot);
                  const slotTotal = slotPlayers.reduce((sum, p) => sum + p.price, 0);
                  
                  return (
                    <div key={slot} className="bg-gray-800 p-4 rounded">
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="font-semibold">{slot} ({slotPlayers.length}/{max})</h3>
                        <span className="text-sm text-gray-400">${slotTotal}</span>
                      </div>
                      {slotPlayers.length === 0 ? (
                        <p className="text-gray-500 text-sm">Empty</p>
                      ) : (
                        <div className="space-y-2">
                          {slotPlayers.map(player => (
                            <div key={player.id} className="flex justify-between items-center bg-gray-700 p-2 rounded">
                              <div>
                                <span className="font-medium">{player.name}</span>
                                <span className="text-xs text-gray-400 ml-2">({player.pos})</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm">${player.price}</span>
                                <button
                                  onClick={() => removePlayer(player.id)}
                                  className="px-2 py-1 bg-red-600 hover:bg-red-700 rounded text-xs transition-colors"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                
                {wonPlayers.length > 0 && (
                  <button
                    onClick={exportRoster}
                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                  >
                    Export Roster CSV
                  </button>
                )}
              </div>
            )}

            {activeTab === 'STRATEGY' && (
              <div className="space-y-4">
                <div className="bg-gray-800 p-4 rounded">
                  <h3 className="font-semibold mb-3">Budget Allocation</h3>
                  <div className="space-y-3">
                    {POSITIONS.map(pos => (
                      <div key={pos} className="flex items-center gap-3">
                        <span className="w-12 text-sm font-medium">{pos}</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={strategy.alloc[pos]}
                          onChange={(e) => handleStrategyChange(pos, parseInt(e.target.value))}
                          className="flex-1"
                        />
                        <span className="w-12 text-right text-sm">{strategy.alloc[pos]}%</span>
                      </div>
                    ))}
                  </div>
                  <div className={`mt-3 pt-3 border-t border-gray-700 text-sm ${
                    totalAllocation === 100 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    Total: {totalAllocation}% {totalAllocation !== 100 && '(must equal 100%)'}
                  </div>
                </div>

                <div className="bg-gray-800 p-4 rounded">
                  <h3 className="font-semibold mb-3">Position Priority</h3>
                  <div className="space-y-2">
                    {POSITIONS.map(pos => (
                      <div key={pos} className="flex items-center gap-3">
                        <span className="w-12 text-sm font-medium">{pos}</span>
                        <select
                          value={strategy.priority[pos]}
                          onChange={(e) => setStrategy({
                            ...strategy,
                            priority: { ...strategy.priority, [pos]: parseInt(e.target.value) }
                          })}
                          className="flex-1 px-3 py-1 bg-gray-700 rounded"
                        >
                          <option value={1}>1 (Most Protected)</option>
                          <option value={2}>2</option>
                          <option value={3}>3</option>
                          <option value={4}>4</option>
                          <option value={5}>5 (Least Protected)</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gray-800 p-4 rounded">
                  <h3 className="font-semibold mb-3">Variance Analysis</h3>
                  <div className="space-y-2">
                    {POSITIONS.map(pos => {
                      const target = Math.round((strategy.alloc[pos] / 100) * budget);
                      const adjusted = Math.round((adjustedTargets[pos] / 100) * budget);
                      const actual = positionSpending[pos];
                      const variance = actual - adjusted;
                      
                      return (
                        <div key={pos} className="bg-gray-700 p-3 rounded">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-medium">{pos}</span>
                            <div className="text-right text-sm">
                              <p>Target: ${target}</p>
                              {adjusted !== target && <p className="text-orange-400">Adjusted: ${adjusted}</p>}
                              <p>Actual: ${actual}</p>
                              <p className={variance > 0 ? 'text-red-400' : variance < 0 ? 'text-green-400' : 'text-gray-400'}>
                                {variance > 0 ? 'Over' : variance < 0 ? 'Under' : 'On target'}: ${Math.abs(variance)}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6 space-y-4">
              <div className="bg-gray-800 p-4 rounded">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium">Budget</label>
                  <input
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(parseInt(e.target.value) || 200)}
                    className="w-20 px-2 py-1 bg-gray-700 rounded text-center"
                    min="1"
                  />
                </div>
              </div>

              <div className="bg-gray-800 p-4 rounded">
                <label className="block text-sm font-medium mb-2">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="League tendencies, reminders..."
                  className="w-full px-3 py-2 bg-gray-700 rounded resize-none h-20"
                />
              </div>

              <button
                onClick={() => {
                  if (confirm('Reset all data? This cannot be undone.')) {
                    resetAll();
                    showToast('All data reset');
                  }
                }}
                className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 rounded transition-colors"
              >
                Reset All Data
              </button>
            </div>
          </div>
        </>
      ) : (
        /* Mock Opponents Section */
        <div className="max-w-md mx-auto p-4">
          <div className="text-center mb-6">
            <div className="text-3xl mb-2">👑</div>
            <h1 className="text-2xl font-bold mb-2 bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
              Big Beautiful Team
            </h1>
            <p className="text-gray-400 text-sm">Fantasy Football Royalty Since Tonight</p>
          </div>

          <div className="bg-gray-800 rounded-lg p-4 mb-6">
            <h2 className="text-center mb-3 font-semibold">🔥 Roast Generator 🔥</h2>
            <div className="bg-gray-700 rounded-lg p-4 mb-4 min-h-[60px] flex items-center justify-center">
              <p className="text-center italic">"{currentInsult}"</p>
            </div>
            <button
              onClick={generateInsult}
              className="w-full bg-red-600 hover:bg-red-700 py-2 rounded transition-colors"
            >
              Generate Fresh Roast 🔥
            </button>
            <div className="text-center text-xs text-gray-400 mt-2">
              Roasts delivered: {mockCount}
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-4 mb-6">
            <h2 className="text-center mb-3 font-semibold">📊 Your Season Predictions 📊</h2>
            <div className="space-y-3">
              {FAKE_STATS.map((stat, index) => (
                <div key={index} className="flex justify-between items-center bg-gray-700 rounded p-2">
                  <span className="text-sm">{stat.label}:</span>
                  <span className="text-yellow-400 font-mono">{stat.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-4 mb-6">
            <h2 className="text-center mb-3 font-semibold">🏆 Pre-Season Power Rankings 🏆</h2>
            <div className="space-y-2">
              {POWER_RANKINGS.map((team, index) => (
                <div 
                  key={index} 
                  className={`p-3 rounded-lg ${
                    index === 0 
                      ? 'bg-gradient-to-r from-yellow-600 to-orange-600 text-black' 
                      : 'bg-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm opacity-75">#{team.rank}</span>
                      <span className={index === 0 ? "font-bold" : ""}>{team.team}</span>
                    </div>
                    <span className="text-xs">{team.record}</span>
                  </div>
                  <div className="text-xs opacity-75">{team.note}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-4 mb-6">
            <h2 className="text-center mb-3 font-semibold">🎯 Draft Night Bingo 🎯</h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {DRAFT_BINGO_ITEMS.map((item, index) => (
                <div key={index} className="bg-gray-700 p-2 rounded text-center">
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-800 to-blue-800 rounded-lg p-4 mb-6 text-center">
            <div className="text-2xl mb-2">🏆</div>
            <h2 className="text-lg font-semibold mb-2">Championship Inevitable</h2>
            <p className="text-sm opacity-90">
              While you're all fighting for second place, Big Beautiful Team is already planning the victory parade.
            </p>
            <div className="mt-4 text-xs bg-black bg-opacity-30 rounded p-2">
              Trophy engraving in progress...
            </div>
          </div>

          <button
            onClick={handleShare}
            className="w-full bg-green-600 hover:bg-green-700 py-3 rounded transition-colors"
          >
            📱 Share the Roast
          </button>
          
          <div className="text-center text-xs text-gray-400 mt-3">
            Best viewed while crying about your draft picks 😭
          </div>
        </div>
      )}
    </div>
  );
}

export default App;