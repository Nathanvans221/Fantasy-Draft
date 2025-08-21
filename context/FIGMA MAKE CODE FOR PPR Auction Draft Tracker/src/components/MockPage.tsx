import { useState } from 'react';
import { MOCK_INSULTS, FAKE_STATS, POWER_RANKINGS, DRAFT_BINGO_ITEMS } from '../constants/mockData';

export default function MockPage() {
  const [currentInsult, setCurrentInsult] = useState(MOCK_INSULTS[0]);
  const [mockCount, setMockCount] = useState(0);

  const generateInsult = () => {
    const randomInsult = MOCK_INSULTS[Math.floor(Math.random() * MOCK_INSULTS.length)];
    setCurrentInsult(randomInsult);
    setMockCount(prev => prev + 1);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Big Beautiful Team - Fantasy Football Roast',
        text: `"${currentInsult}" - Get roasted by the soon-to-be fantasy champion! 🔥`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(`"${currentInsult}" - Get roasted by Big Beautiful Team! 🔥`);
      alert('Roast copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 max-w-md mx-auto">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="text-3xl mb-2">👑</div>
        <h1 className="mb-2 bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
          Big Beautiful Team
        </h1>
        <p className="text-gray-400 text-sm">Fantasy Football Royalty Since Tonight</p>
      </div>

      {/* Insult Generator */}
      <div className="bg-gray-800 rounded-lg p-4 mb-6">
        <h2 className="mb-3 text-center">🔥 Roast Generator 🔥</h2>
        <div className="bg-gray-700 rounded-lg p-4 mb-4 min-h-16 flex items-center justify-center">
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

      {/* Fake Season Predictions */}
      <div className="bg-gray-800 rounded-lg p-4 mb-6">
        <h2 className="mb-3 text-center">📊 Your Season Predictions 📊</h2>
        <div className="space-y-3">
          {FAKE_STATS.map((stat, index) => (
            <div key={index} className="flex justify-between items-center bg-gray-700 rounded p-2">
              <span className="text-sm">{stat.label}:</span>
              <span className="text-yellow-400 font-mono">{stat.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Pre-Season Power Rankings */}
      <div className="bg-gray-800 rounded-lg p-4 mb-6">
        <h2 className="mb-3 text-center">🏆 Pre-Season Power Rankings 🏆</h2>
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

      {/* Draft Night Bingo */}
      <div className="bg-gray-800 rounded-lg p-4 mb-6">
        <h2 className="mb-3 text-center">🎯 Draft Night Bingo 🎯</h2>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {DRAFT_BINGO_ITEMS.map((item, index) => (
            <div key={index} className="bg-gray-700 p-2 rounded text-center">
              {item}
            </div>
          ))}
        </div>
      </div>

      {/* Championship Declaration */}
      <div className="bg-gradient-to-r from-purple-800 to-blue-800 rounded-lg p-4 mb-6 text-center">
        <div className="text-2xl mb-2">🏆</div>
        <h2 className="mb-2">Championship Inevitable</h2>
        <p className="text-sm opacity-90">
          While you're all fighting for second place, Big Beautiful Team is already planning the victory parade.
        </p>
        <div className="mt-4 text-xs bg-black bg-opacity-30 rounded p-2">
          Trophy engraving in progress...
        </div>
      </div>

      {/* Share Buttons */}
      <div className="space-y-3">
        <button
          onClick={handleShare}
          className="w-full bg-green-600 hover:bg-green-700 py-3 rounded transition-colors"
        >
          📱 Share the Roast
        </button>
        
        <div className="text-center text-xs text-gray-400">
          Best viewed while crying about your draft picks 😭
        </div>
      </div>
    </div>
  );
}