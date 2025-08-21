# PPR Auction Draft Tracker

A mobile-first, single-page React app for managing a $200 PPR auction fantasy football draft. Built with React, TypeScript, and Tailwind CSS.

## Features

### Core Functionality
- **Budget Management**: $200 default budget (editable)
- **Roster Slots**: QB×1, RB×2, WR×2, TE×1, DST×1, FLEX×2 (RB/WR/TE only)
- **Persistent Storage**: All data saved to localStorage
- **Mobile-First Design**: Optimized for ~390px width with 44px tap targets

### Key Features
- **Tab Navigation**: ALL, QB, RB, WR, TE, DST, TARGETS, ROSTER, STRATEGY
- **Real-time Metrics**: Spent, Remaining, Slots Left, Avg $/Slot
- **Budget Breakdown**: Per-position spending with variance tracking
- **Auto-Slotting**: Intelligent player placement (native slot → FLEX → block)
- **Price Modal**: Numeric input with target vs final comparison
- **Search & Filter**: Find targets quickly by name or position
- **Duplicate Detection**: Confirms before adding duplicate players

### Targets Management
- **Suggested Targets**: Pre-populated list of 30 players
- **Add Custom Targets**: Name, position, target price, notes
- **Remove Targets**: Click × to remove from list
- **Restore on Remove**: Removed roster players return to targets list
- **CSV Import**: Bulk import targets from CSV file

### Strategy Tab
- **Budget Allocation**: Set % per position (must sum to 100%)
- **Position Priority**: 1-5 ranking (1 = most protected)
- **Auto-Reallocation**: Overspending redistributes to lower-priority positions
- **Variance Analysis**: Target vs Actual vs Adjusted with color coding
- **Default Strategy**: RB 40%(1), WR 35%(2), TE 8%(3), QB 15%(4), DST 2%(5)

### Data Management
- **Export Roster**: Download roster as CSV
- **Import Targets**: Upload CSV with format: Name, Position, Target Price, Notes
- **Reset All**: Clear all data and return to defaults
- **Safe Storage**: Handles corrupt localStorage gracefully

## Local Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

## Deploy to Vercel

### Option 1: Via Vercel CLI
```bash
# Install Vercel CLI globally
npm i -g vercel

# Deploy to Vercel
vercel

# Follow the prompts to link/create project
```

### Option 2: Via GitHub
1. Push this code to a GitHub repository
2. Go to [vercel.com](https://vercel.com)
3. Click "Add New" → "Project"
4. Import your GitHub repository
5. Click "Deploy" (all settings are pre-configured)

### Option 3: Direct Upload
1. Run `npm run build` to create production build
2. Go to [vercel.com](https://vercel.com)
3. Drag the `dist` folder to the deployment area

## Usage

### Adding Players
1. Browse targets in ALL/position tabs
2. Click "Add @ $X" to open price modal
3. Adjust price if needed
4. Confirm to add to roster

### Managing Strategy
1. Go to STRATEGY tab
2. Adjust % allocation per position
3. Set priority rankings
4. View real-time variance analysis

### Keyboard Shortcuts (Price Modal)
- **Enter**: Confirm and add player
- **Escape**: Cancel and close modal

## Data Schema

### localStorage Keys
- `draft_budget`: Budget amount (number)
- `draft_won`: Array of Won players
- `draft_notes`: User notes (string)
- `draft_tab`: Active tab (string)
- `draft_targets`: Array of Target players
- `draft_strategy`: Strategy configuration
- `draft_version`: Schema version ("1")

### Target Schema
```typescript
{
  id: string,
  name: string,
  pos: "QB" | "RB" | "WR" | "TE" | "DST",
  target: number,
  notes?: string
}
```

### Won Player Schema
```typescript
{
  id: string,
  name: string,
  pos: "QB" | "RB" | "WR" | "TE" | "DST",
  price: number,
  slot: "QB" | "RB" | "WR" | "TE" | "DST" | "FLEX",
  originalTargetId?: string
}
```

## CSV Format

### Import Targets
```csv
Name,Position,Target Price,Notes
Christian McCaffrey,RB,68,Elite PPR back
Tyreek Hill,WR,55,Target monster
```

### Export Roster
```csv
Name,Position,Price,Slot
Christian McCaffrey,RB,65,RB
Tyreek Hill,WR,52,WR
```

## Acceptance Criteria Met
✅ Add: target → modal → roster; removed from targets; metrics update  
✅ Remove: roster → restore to targets; metrics update  
✅ Strategy: % totals 100; overspend redistributes per priority; variances update  
✅ Persistence: refresh retains roster, targets, notes, tab, strategy  
✅ Mobile-first design with proper tap targets  
✅ Export/Import CSV functionality  
✅ All edge cases handled with toasts  

## License

MIT