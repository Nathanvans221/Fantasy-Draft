import { useState } from 'react';
import DraftTracker from './components/DraftTracker';
import MockPage from './components/MockPage';

export default function App() {
  const [currentPage, setCurrentPage] = useState<'draft' | 'mock'>('draft');

  return (
    <div className="dark">
      {/* Navigation */}
      <div className="bg-gray-800 p-2 sticky top-0 z-50">
        <div className="max-w-md mx-auto flex gap-2">
          <button
            onClick={() => setCurrentPage('draft')}
            className={`flex-1 py-2 px-4 rounded text-sm transition-colors ${
              currentPage === 'draft'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            📊 Draft Tracker
          </button>
          <button
            onClick={() => setCurrentPage('mock')}
            className={`flex-1 py-2 px-4 rounded text-sm transition-colors ${
              currentPage === 'mock'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            👑 Mock Opponents
          </button>
        </div>
      </div>

      {/* Page Content */}
      {currentPage === 'draft' ? <DraftTracker /> : <MockPage />}
    </div>
  );
}