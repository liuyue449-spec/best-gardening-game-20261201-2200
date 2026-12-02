// Sunpatch Garden — config: every number the game balances on lives here.
// Crops, seasons, prices, the garden's shape and the day's length.
export const VIEW = { width: 1280, height: 720 };
export const TOP_BAR = 58;
export const SIDE_PANEL = 252;
export const BOTTOM_BAR = 34;

// The garden floor: x/y of the play area inside the window (right of the panel).
export const GARDEN = { x: 268, y: 74, width: 996, height: 596 };

// Beds: 3 columns x 2 rows; each bed holds 2 x 2 plots.
export const BEDS = { cols: 3, rows: 2, plotsPerBed: 4 };
export const PLOT = { width: 128, height: 88, gapX: 18, gapY: 16 };
export const BED_PAD = 14;

export const DAY_SECONDS = 25;
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', ground: '#8fce6e', sky: '#bfe8a8' },
  { id: 'summer', name: 'Summer', color: '#f2b705', ground: '#a5d84f', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', ground: '#c9a25e', sky: '#f6cf9a' },
  { id: 'winter', name: 'Winter', color: '#7fb2d9', ground: '#cfdde8', sky: '#dceaf5' },
];

// A crop: how many watered days each stage takes, what it sells for,
// which seasons it will grow in, and the colour its ripe fruit wears.
export const CROPS = [
  {
    id: 'carrot', name: 'Ember Carrot', seedPrice: 2, sellPrice: 6,
    daysPerStage: 1, seasons: ['spring', 'summer', 'autumn', 'winter'],
    leaf: '#3f9e4d', fruit: '#e8722a', blurb: 'Fast and hardy. Grows in any season.',
  },
  {
    id: 'tomato', name: 'Lantern Tomato', seedPrice: 4, sellPrice: 12,
    daysPerStage: 2, seasons: ['spring', 'summer'],
    leaf: '#2f8f3e', fruit: '#e23b2e', blurb: 'Round and red. Loves warm soil.',
  },
  {
    id: 'pumpkin', name: 'Moon Pumpkin', seedPrice: 6, sellPrice: 20,
    daysPerStage: 2, seasons: ['summer', 'autumn'],
    leaf: '#4a7d33', fruit: '#ef8f1f', blurb: 'Big and slow. Worth the wait.',
  },
  {
    id: 'starberry', name: 'Starberry', seedPrice: 8, sellPrice: 30,
    daysPerStage: 3, seasons: ['summer'],
    leaf: '#5b8c5a', fruit: '#8a5fd0', blurb: 'Summer only. Sweet as starlight.',
  },
];

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 ripe.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Ripe'];
export const MAX_STAGE = 3;

export const TOOLS = [
  { id: 'seeds', name: 'Seed Pouch', key: '1', hint: 'Click a plot to plant the selected seed' },
  { id: 'water', name: 'Watering Can', key: '2', hint: 'Click a plot to water it (or the well to refill)' },
  { id: 'harvest', name: 'Harvest Basket', key: '3', hint: 'Click a ripe crop to harvest it' },
];

export const CAN_CAPACITY = 8;
export const START_COINS = 40;
export const START_SEEDS = { carrot: 4, tomato: 2, pumpkin: 1, starberry: 0 };
export const SEASON_QUOTA = 8; // harvests in a season earns the bonus
export const SEASON_BONUS = 30;
export const MAX_SNAILS = 2;
export const SNAIL_EAT_DAYS = 2;

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', chance: 0.6 },
  { id: 'cloudy', name: 'Cloudy', chance: 0.25 },
  { id: 'rainy', name: 'Rainy', chance: 0.15 },
];

export const GARDENER = { speed: 260, radius: 20 };
export const WELL = { x: 1210, y: 618, radius: 30 };
export const COMPOST = { x: 305, y: 618, radius: 24 };

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}
export function seasonById(id) {
  return SEASONS.find((s) => s.id === id);
}
export function seasonIndexOf(day) {
  // day is 1-based across the year: 1-7 spring, 8-14 summer, 15-21 autumn, 22-28 winter.
  return Math.floor(((day - 1) % 28) / DAYS_PER_SEASON);
}
export function seasonOfDay(day) {
  return SEASONS[seasonIndexOf(day)];
}
